/**
 * Communication Log Domain - Service
 *
 * Builds a unified timeline for a household by merging:
 * 1. Manual notes from the HouseholdNote table
 * 2. Derived system events from Invitation and Gift tables
 *
 * System events are read-only aggregations - never stored redundantly.
 */

// biome-ignore lint/style/noRestrictedImports: cross-domain read-only aggregation requires direct DB access for derived timeline events
import type { PrismaClient } from '@prisma/client'
import { TRPCError } from '@trpc/server'
import type { AuthzContext } from '~/server/authz/authorization.types'
import { requirePermission } from '~/server/authz/permission-checker'
import type { CommunicationLogRepository } from '~/server/domains/communication-log/communication-log.repository'
import {
  type CommunicationLogEntry,
  type HouseholdNote,
  INVITATION_SENT_NOTE,
} from '~/server/domains/communication-log/communication-log.types'

const isInvitationSentMarker = (note: HouseholdNote) =>
  note.actorType === INVITATION_SENT_NOTE.actorType && note.message === INVITATION_SENT_NOTE.message

export class CommunicationLogService {
  constructor(
    private repository: CommunicationLogRepository,
    private db: PrismaClient
  ) {}

  /**
   * Build the unified timeline for a household.
   * Merges manual notes with derived system events, sorted newest first.
   */
  async getTimelineForHousehold(
    ctx: AuthzContext,
    weddingId: string,
    householdId: string
  ): Promise<CommunicationLogEntry[]> {
    requirePermission(ctx, { guest: ['read'] })

    // Verify household belongs to the active wedding
    const household = await this.db.household.findFirst({
      where: { id: householdId, weddingId },
      select: { id: true },
    })
    if (!household) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Household does not belong to your wedding',
      })
    }

    const [notes, invitations, gifts] = await Promise.all([
      this.repository.findByHouseholdId(householdId),
      this.getInvitationsForHousehold(householdId),
      this.getThankYouGiftsForHousehold(householdId),
    ])

    const entries: CommunicationLogEntry[] = []

    const sentMarkers = notes.filter(isInvitationSentMarker)
    for (const marker of sentMarkers) {
      entries.push({
        type: 'INVITATION_SENT',
        message: 'Invitation sent',
        date: marker.createdAt,
        id: marker.id,
      })
    }
    const invitationSent = sentMarkers.length > 0

    // Manual notes → NOTE entries
    for (const note of notes) {
      if (isInvitationSentMarker(note)) continue
      entries.push({
        type: 'NOTE',
        message: note.message,
        date: note.createdAt,
        id: note.id,
        actorType: note.actorType === 'etta' ? 'etta' : 'couple',
      })
    }

    // Invitations → GUEST_LIST_ADDED and RSVP_RECEIVED entries
    for (const inv of invitations) {
      const eventName = inv.event.name
      const guestName = `${inv.guest.firstName} ${inv.guest.lastName}`.trim()

      // Invitation rows are guest-list membership, not a record of anything sent.
      if (inv.rsvp === 'Not Invited') continue

      entries.push({
        type: 'GUEST_LIST_ADDED',
        message:
          inv.submittedAt || invitationSent
            ? `${guestName} added to the ${eventName} guest list`
            : `${guestName} added to the ${eventName} guest list, awaiting invitation`,
        date: inv.invitedAt,
        eventId: inv.eventId,
        eventName,
      })

      if (inv.submittedAt) {
        entries.push({
          type: 'RSVP_RECEIVED',
          message: `${guestName} RSVP'd ${inv.rsvp} for ${eventName}`,
          date: inv.submittedAt,
          eventId: inv.eventId,
          eventName,
          rsvp: inv.rsvp,
          guestName,
        })
      }
    }

    // Gifts with thank-you sent → THANK_YOU_SENT entries
    for (const gift of gifts) {
      if (gift.thankYouSentAt) {
        entries.push({
          type: 'THANK_YOU_SENT',
          message: `Thank you sent for ${gift.event.name}`,
          date: gift.thankYouSentAt,
          eventId: gift.eventId,
          eventName: gift.event.name,
        })
      }
    }

    // Sort by date descending (newest first)
    entries.sort((a, b) => b.date.getTime() - a.date.getTime())

    return entries
  }

  /**
   * Add a manual note to a household's communication log
   */
  async addNote(
    ctx: AuthzContext,
    weddingId: string,
    householdId: string,
    message: string,
    actorType: 'couple' | 'etta' = 'couple'
  ): Promise<HouseholdNote> {
    requirePermission(ctx, { guest: ['update'] })

    // weddingId is from the auth session; FK constraints on HouseholdNote ensure
    // both householdId and weddingId are valid references
    return this.repository.create({
      householdId,
      weddingId,
      message,
      actorType,
    })
  }

  /**
   * Household IDs marked "invitation sent"
   */
  async getInvitationSentHouseholdIds(ctx: AuthzContext, weddingId: string): Promise<string[]> {
    requirePermission(ctx, { guest: ['read'] })
    return this.repository.findInvitationSentHouseholdIds(weddingId)
  }

  /**
   * Mark (or unmark) parties as having been sent their invitation
   */
  async setInvitationSent(
    ctx: AuthzContext,
    weddingId: string,
    householdIds: string[],
    sent: boolean
  ): Promise<{ updated: number }> {
    requirePermission(ctx, { guest: ['update'] })

    const uniqueIds = [...new Set(householdIds)]
    const ownedCount = await this.db.household.count({
      where: { id: { in: uniqueIds }, weddingId },
    })
    if (ownedCount !== uniqueIds.length) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Household does not belong to your wedding',
      })
    }

    if (!sent) {
      return { updated: await this.repository.deleteInvitationSentMarkers(weddingId, uniqueIds) }
    }

    const alreadySent = new Set(
      await this.repository.findInvitationSentHouseholdIds(weddingId, uniqueIds)
    )
    const toMark = uniqueIds.filter((id) => !alreadySent.has(id))
    return { updated: await this.repository.createInvitationSentMarkers(weddingId, toMark) }
  }

  /**
   * Delete a manual note from a household's communication log
   */
  async deleteNote(ctx: AuthzContext, weddingId: string, noteId: string): Promise<HouseholdNote> {
    requirePermission(ctx, { guest: ['update'] })

    const belongsToWedding = await this.repository.belongsToWedding(noteId, weddingId)
    if (!belongsToWedding) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Note does not belong to your wedding',
      })
    }

    return this.repository.delete(noteId)
  }

  /**
   * Get all invitations for guests in a household, with event and guest details
   */
  private async getInvitationsForHousehold(householdId: string) {
    return this.db.invitation.findMany({
      where: {
        guest: { householdId },
      },
      select: {
        eventId: true,
        rsvp: true,
        invitedAt: true,
        submittedAt: true,
        event: { select: { name: true } },
        guest: { select: { firstName: true, lastName: true } },
      },
    })
  }

  /**
   * Get gifts with thank-you timestamps for a household
   */
  private async getThankYouGiftsForHousehold(householdId: string) {
    return this.db.gift.findMany({
      where: {
        householdId,
        thankYouSentAt: { not: null },
      },
      select: {
        eventId: true,
        thankYouSentAt: true,
        event: { select: { name: true } },
      },
    })
  }
}
