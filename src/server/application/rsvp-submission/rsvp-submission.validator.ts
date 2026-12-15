/**
 * RSVP Submission Application Service - Validators
 *
 * Zod schemas for validating RSVP form submissions.
 */

import { z } from 'zod'
import { MAX_KIDS_PER_RSVP } from '~/lib/guests/kids'

/**
 * Schema for RSVP response (guest/event combination)
 */
export const rsvpResponseSchema = z.object({
  eventId: z.string(),
  guestId: z.number(),
  rsvp: z.string(),
})

export type RsvpResponseSchemaInput = z.infer<typeof rsvpResponseSchema>

/**
 * Schema for question answers
 */
export const answerToQuestionSchema = z.object({
  questionId: z.string(),
  questionType: z.string(),
  response: z.string(),
  guestId: z.number().nullish(),
  householdId: z.string().nullish(),
  selectedOptionId: z.string().optional(),
  guestFirstName: z.string().optional().nullish(),
  guestLastName: z.string().optional().nullish(),
})

export type AnswerToQuestionSchemaInput = z.infer<typeof answerToQuestionSchema>

/**
 * Name the household gives a granted plus-one (tag-along) at RSVP time
 */
export const plusOneNameSchema = z.object({
  guestId: z.number(),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
})

/**
 * Schema for complete RSVP form submission
 */
export const submitRsvpSchema = z
  .object({
    rsvpResponses: z.array(rsvpResponseSchema),
    answersToQuestions: z.array(answerToQuestionSchema),
    plusOneNames: z.array(plusOneNameSchema).max(20).optional().default([]),
    // guestId here is the "Plus One"-tagged host bringing this new guest
    newPlusOnes: z.array(plusOneNameSchema).max(20).optional().default([]),
    // guestId here is the "Can Bring Kids"-tagged parent; one entry per child
    newKids: z.array(plusOneNameSchema).max(MAX_KIDS_PER_RSVP).optional().default([]),
  })
  .superRefine((data, ctx) => {
    const rsvpKeys = new Set<string>()
    data.rsvpResponses.forEach((response, index) => {
      const key = `${response.eventId}:${response.guestId}`
      if (rsvpKeys.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Duplicate RSVP response for the same guest and event',
          path: ['rsvpResponses', index],
        })
        return
      }
      rsvpKeys.add(key)
    })

    const plusOneIds = new Set<number>()
    data.plusOneNames.forEach((entry, index) => {
      if (plusOneIds.has(entry.guestId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Duplicate plus-one name for the same guest',
          path: ['plusOneNames', index],
        })
        return
      }
      plusOneIds.add(entry.guestId)
    })

    const hostIds = new Set<number>()
    data.newPlusOnes.forEach((entry, index) => {
      if (hostIds.has(entry.guestId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Only one plus-one per guest',
          path: ['newPlusOnes', index],
        })
        return
      }
      hostIds.add(entry.guestId)
    })

    const answerKeys = new Set<string>()
    data.answersToQuestions.forEach((answer, index) => {
      const key = `${answer.questionId}:${answer.guestId ?? -1}:${answer.householdId ?? '-1'}`
      if (answerKeys.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Duplicate question answer for the same question and guest/household',
          path: ['answersToQuestions', index],
        })
        return
      }
      answerKeys.add(key)
    })
  })

export type SubmitRsvpSchemaInput = z.infer<typeof submitRsvpSchema>

export const submitPublicRsvpSchema = submitRsvpSchema.extend({
  subUrl: z.string().min(1, 'Sub URL is required'),
  // The public RSVP submission is scoped by subUrl (the wedding website the guest
  // is RSVPing on). A token is only present when the guest arrived via a shared
  // self-fill link, so it's optional.
  token: z
    .string()
    .regex(/^[a-f0-9]{32}$/, 'Invalid RSVP token format')
    .optional(),
})

export type SubmitPublicRsvpSchemaInput = z.infer<typeof submitPublicRsvpSchema>
