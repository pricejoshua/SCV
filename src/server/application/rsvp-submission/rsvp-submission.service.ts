/**
 * RSVP Submission Application Service
 *
 * Handles the complete RSVP submission flow from the guest-facing website.
 * Orchestrates multiple domains:
 * - Invitation domain (RSVP status updates)
 * - Question domain (answer submissions)
 * - Wedding domain (public token validation)
 */

// biome-ignore lint/style/noRestrictedImports: Application services use PrismaClient for cross-domain transactions
import type { Prisma, PrismaClient } from '@prisma/client'
import { TRPCError } from '@trpc/server'
import { hasKidsTag } from '~/lib/guests/kids'
import { hasPlusOneTag, plusOneEligibleHostIds } from '~/lib/guests/plus-one'
import type {
  SubmitPublicRsvpSchemaInput,
  SubmitRsvpSchemaInput,
} from '~/server/application/rsvp-submission/rsvp-submission.validator'
import type { AuthzContext } from '~/server/authz/authorization.types'
import { requirePermission } from '~/server/authz/permission-checker'
import type { GuestRepository } from '~/server/domains/guest/guest.repository'
import type { HouseholdRepository } from '~/server/domains/household/household.repository'
import { InvitationRepository } from '~/server/domains/invitation/invitation.repository'
import { QuestionRepository } from '~/server/domains/question/question.repository'
import type { WeddingRepository } from '~/server/domains/wedding/wedding.repository'

// Re-use types from validator for internal use
type RsvpResponse = SubmitRsvpSchemaInput['rsvpResponses'][number]
type AnswerToQuestion = SubmitRsvpSchemaInput['answersToQuestions'][number]

export class RsvpSubmissionService {
  constructor(
    private invitationRepo: InvitationRepository,
    _questionRepo: QuestionRepository,
    private guestRepo: GuestRepository,
    private householdRepo: HouseholdRepository,
    private weddingRepo: WeddingRepository,
    private db: PrismaClient
  ) {}

  async submitManagedRsvp(
    ctx: AuthzContext,
    weddingId: string,
    data: SubmitRsvpSchemaInput
  ): Promise<{ success: boolean }> {
    requirePermission(ctx, { rsvp: ['edit_response'] })
    await this.ensureSubmissionBelongsToWedding(weddingId, data)
    return this.submitRsvp(data)
  }

  async submitPublicRsvp(data: SubmitPublicRsvpSchemaInput): Promise<{ success: boolean }> {
    const weddingId = await this.resolvePublicSubmitWeddingId(data.subUrl, data.token)
    await this.ensureSubmissionBelongsToWedding(weddingId, data)

    return this.submitRsvp({
      rsvpResponses: data.rsvpResponses,
      answersToQuestions: data.answersToQuestions,
      plusOneNames: data.plusOneNames,
      newPlusOnes: data.newPlusOnes,
      newKids: data.newKids,
    })
  }

  /**
   * Resolve the wedding a public RSVP submission belongs to.
   *
   * Guests reach the RSVP form from the wedding website (name search or
   * save-the-date recognition), so the submission is scoped by the website's
   * subUrl — mirroring the public name search. A shared self-fill link may still
   * carry a token, which is honored as a fallback. The submission is separately
   * verified to belong to this wedding in `ensureSubmissionBelongsToWedding`.
   */
  private async resolvePublicSubmitWeddingId(
    subUrl: string,
    token: string | undefined
  ): Promise<string> {
    const website = await this.db.website.findFirst({
      where: { subUrl },
      select: { weddingId: true, isRsvpEnabled: true },
    })

    if (website?.isRsvpEnabled) {
      return website.weddingId
    }

    if (token) {
      return this.getWeddingIdFromValidToken(subUrl, token)
    }

    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'RSVP is not available for this wedding',
    })
  }

  async submitRsvp(data: SubmitRsvpSchemaInput): Promise<{ success: boolean }> {
    await this.db.$transaction(async (tx) => {
      const txInvitationRepo = new InvitationRepository(tx)
      const txQuestionRepo = new QuestionRepository(tx)

      await Promise.all(
        (data.plusOneNames ?? []).map((entry) =>
          tx.guest.update({
            where: { id: entry.guestId },
            data: { firstName: entry.firstName, lastName: entry.lastName },
          })
        )
      )

      await Promise.all(
        data.rsvpResponses.map(async (response: RsvpResponse) => {
          await txInvitationRepo.update(response.guestId, response.eventId, {
            rsvp: response.rsvp,
            submittedAt: new Date(),
          })
        })
      )

      // After the invitation updates, so each +1 copies the host's new answers.
      await this.createPlusOnes(tx, data.newPlusOnes ?? [])
      await this.createKids(tx, data.newKids ?? [])

      await Promise.all(
        data.answersToQuestions.map(async (answer: AnswerToQuestion) => {
          if (answer.questionType === 'Option') {
            await this.processOptionAnswer(txQuestionRepo, answer)
          } else {
            await this.processTextAnswer(txQuestionRepo, answer)
          }
        })
      )
    })

    return { success: true }
  }

  private async processOptionAnswer(
    questionRepo: QuestionRepository,
    answer: AnswerToQuestion
  ): Promise<void> {
    const guestId = answer.guestId ?? -1
    const householdId = answer.householdId ?? '-1'

    await questionRepo.deleteAnswer(answer.questionId, guestId, householdId)

    const existingResponse = await questionRepo.findOptionResponse(
      answer.questionId,
      guestId,
      householdId
    )

    if (existingResponse === null) {
      await questionRepo.upsertOptionResponse({
        questionId: answer.questionId,
        optionId: answer.response,
        guestId,
        guestFirstName: answer.guestFirstName,
        guestLastName: answer.guestLastName,
        householdId,
      })
      await questionRepo.adjustOptionResponseCount(answer.response, 1)
      return
    }

    if (existingResponse.optionId !== answer.response) {
      await questionRepo.upsertOptionResponse({
        questionId: answer.questionId,
        optionId: answer.response,
        guestId,
        guestFirstName: answer.guestFirstName,
        guestLastName: answer.guestLastName,
        householdId,
      })
      await questionRepo.adjustOptionResponseCount(existingResponse.optionId, -1)
      await questionRepo.adjustOptionResponseCount(answer.response, 1)
    }
  }

  private async processTextAnswer(
    questionRepo: QuestionRepository,
    answer: AnswerToQuestion
  ): Promise<void> {
    const guestId = answer.guestId ?? -1
    const householdId = answer.householdId ?? '-1'
    const existingResponse = await questionRepo.findOptionResponse(
      answer.questionId,
      guestId,
      householdId
    )

    if (existingResponse !== null) {
      await questionRepo.deleteOptionResponse(answer.questionId, guestId, householdId)
      await questionRepo.adjustOptionResponseCount(existingResponse.optionId, -1)
    }

    await questionRepo.upsertAnswer({
      questionId: answer.questionId,
      guestId,
      householdId,
      response: answer.response,
      guestFirstName: answer.guestFirstName,
      guestLastName: answer.guestLastName,
    })
  }

  private async getWeddingIdFromValidToken(subUrl: string, token: string): Promise<string> {
    const weddingId = await this.weddingRepo.findWeddingIdByValidTokenAndSubUrl(subUrl, token)

    if (!weddingId) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Invalid or expired RSVP token',
      })
    }

    return weddingId
  }

  /**
   * A submission may only rename tag-alongs, add +1s for "Plus One"-tagged
   * hosts and add kids for "Can Bring Kids"-tagged parents, all in the same household as the guests it RSVPs for, so a public
   * RSVP can't touch other households.
   */
  private async ensurePlusOnesAllowed(
    weddingId: string,
    data: Pick<SubmitRsvpSchemaInput, 'rsvpResponses' | 'plusOneNames' | 'newPlusOnes' | 'newKids'>
  ): Promise<void> {
    const plusOneNames = data.plusOneNames ?? []
    const newPlusOnes = data.newPlusOnes ?? []
    const newKids = data.newKids ?? []
    if (plusOneNames.length === 0 && newPlusOnes.length === 0 && newKids.length === 0) return

    const guestIds = [
      ...new Set([
        ...data.rsvpResponses.map((response) => response.guestId),
        ...plusOneNames.map((entry) => entry.guestId),
        ...newPlusOnes.map((entry) => entry.guestId),
        ...newKids.map((entry) => entry.guestId),
      ]),
    ]
    const guests = await this.db.guest.findMany({
      where: { id: { in: guestIds }, weddingId },
      select: {
        id: true,
        householdId: true,
        isTagAlong: true,
        guestTagAssignments: { select: { guestTag: { select: { name: true } } } },
      },
    })
    const guestsById = new Map(guests.map((guest) => [guest.id, guest]))
    const householdIds = new Set(guests.map((guest) => guest.householdId))
    const renamesAreTagAlongs = plusOneNames.every(
      (entry) => guestsById.get(entry.guestId)?.isTagAlong === true
    )
    const hostsAreTagged = newPlusOnes.every((entry) => {
      const host = guestsById.get(entry.guestId)
      return !!host && hasPlusOneTag(host)
    })
    const parentsAreTagged = newKids.every((entry) => {
      const parent = guestsById.get(entry.guestId)
      return !!parent && hasKidsTag(parent)
    })

    if (
      guests.length !== guestIds.length ||
      householdIds.size !== 1 ||
      !renamesAreTagAlongs ||
      !hostsAreTagged ||
      !parentsAreTagged
    ) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Invalid plus-one in RSVP submission',
      })
    }
  }

  /**
   * Add each new +1 as a tag-along in the host's household, invited to the
   * host's events with the host's answer. Hosts whose slot is already used (for
   * example a resubmitted RSVP) are skipped rather than given a second guest.
   */
  private async createPlusOnes(
    tx: Prisma.TransactionClient,
    newPlusOnes: SubmitRsvpSchemaInput['newPlusOnes']
  ): Promise<void> {
    const [first] = newPlusOnes
    if (!first) return

    const host = await tx.guest.findUniqueOrThrow({
      where: { id: first.guestId },
      select: { householdId: true },
    })
    const householdGuests = await tx.guest.findMany({
      where: { householdId: host.householdId },
      select: {
        id: true,
        weddingId: true,
        isTagAlong: true,
        ageGroup: true,
        guestTagAssignments: { select: { guestTag: { select: { name: true } } } },
        invitations: { select: { eventId: true, rsvp: true } },
      },
    })
    const eligibleHostIds = new Set(plusOneEligibleHostIds(householdGuests))
    const now = new Date()

    for (const entry of newPlusOnes) {
      const hostGuest = householdGuests.find((guest) => guest.id === entry.guestId)
      if (!hostGuest || !eligibleHostIds.has(entry.guestId)) continue

      await tx.guest.create({
        data: {
          weddingId: hostGuest.weddingId,
          householdId: host.householdId,
          firstName: entry.firstName,
          lastName: entry.lastName,
          isTagAlong: true,
          isPrimaryContact: false,
          ageGroup: 'ADULT',
          invitations: {
            create: hostGuest.invitations
              .filter((invitation) => invitation.rsvp !== 'Not Invited')
              .map((invitation) => ({
                weddingId: hostGuest.weddingId,
                eventId: invitation.eventId,
                rsvp: invitation.rsvp,
                ...(invitation.rsvp === 'Invited' ? {} : { submittedAt: now }),
              })),
          },
        },
      })
    }
  }

  /**
   * Add each child as a child tag-along in the parent's household, invited to
   * the parent's events with the parent's answer. No cap beyond the schema's:
   * the "Can Bring Kids" grant doesn't fix a number.
   */
  private async createKids(
    tx: Prisma.TransactionClient,
    newKids: SubmitRsvpSchemaInput['newKids']
  ): Promise<void> {
    if (newKids.length === 0) return

    const parentIds = [...new Set(newKids.map((entry) => entry.guestId))]
    const parents = await tx.guest.findMany({
      where: { id: { in: parentIds } },
      select: {
        id: true,
        weddingId: true,
        householdId: true,
        invitations: { select: { eventId: true, rsvp: true } },
      },
    })
    const parentsById = new Map(parents.map((parent) => [parent.id, parent]))
    const now = new Date()

    for (const entry of newKids) {
      const parent = parentsById.get(entry.guestId)
      if (!parent) continue

      await tx.guest.create({
        data: {
          weddingId: parent.weddingId,
          householdId: parent.householdId,
          firstName: entry.firstName,
          lastName: entry.lastName,
          isTagAlong: true,
          isPrimaryContact: false,
          ageGroup: 'CHILD',
          invitations: {
            create: parent.invitations
              .filter((invitation) => invitation.rsvp !== 'Not Invited')
              .map((invitation) => ({
                weddingId: parent.weddingId,
                eventId: invitation.eventId,
                rsvp: invitation.rsvp,
                ...(invitation.rsvp === 'Invited' ? {} : { submittedAt: now }),
              })),
          },
        },
      })
    }
  }

  private async ensureSubmissionBelongsToWedding(
    weddingId: string,
    data: Pick<
      SubmitRsvpSchemaInput,
      'rsvpResponses' | 'answersToQuestions' | 'plusOneNames' | 'newPlusOnes' | 'newKids'
    >
  ): Promise<void> {
    await this.ensurePlusOnesAllowed(weddingId, data)

    if (data.rsvpResponses.length > 0) {
      const invitationCount = await this.invitationRepo.countByWeddingAndGuestEventPairs(
        weddingId,
        data.rsvpResponses.map((response) => ({
          guestId: response.guestId,
          eventId: response.eventId,
        }))
      )

      if (invitationCount !== data.rsvpResponses.length) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Invalid RSVP submission scope for token',
        })
      }
    }

    const guestIds = new Set<number>()
    const householdIds = new Set<string>()

    for (const response of data.rsvpResponses) {
      guestIds.add(response.guestId)
    }

    for (const answer of data.answersToQuestions) {
      if (typeof answer.guestId === 'number') {
        guestIds.add(answer.guestId)
      }

      if (typeof answer.householdId === 'string') {
        householdIds.add(answer.householdId)
      }
    }

    if (guestIds.size > 0) {
      const guestCount = await this.guestRepo.countByIdsInWedding(weddingId, Array.from(guestIds))

      if (guestCount !== guestIds.size) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Invalid RSVP submission scope for token',
        })
      }
    }

    if (householdIds.size > 0) {
      const householdCount = await this.householdRepo.countByIdsInWedding(
        weddingId,
        Array.from(householdIds)
      )

      if (householdCount !== householdIds.size) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Invalid RSVP submission scope for token',
        })
      }
    }
  }
}
