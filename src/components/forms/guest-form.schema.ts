/**
 * Guest Form Schema
 *
 * Reuses server-side validation schemas from household domain.
 * Extends baseHouseholdFields with form-specific additions for unified create/edit mode.
 */

import { z } from 'zod'

import {
  baseHouseholdFields,
  giftInputSchema,
  guestPartyInputSchema,
  hasOnePrimaryContact,
  primaryContactRule,
} from '~/server/domains/household/household.validator'

/**
 * Base form schema (without validation refinement for cleaner types)
 * Extends server's baseHouseholdFields with form-specific fields:
 * - householdId: empty string for create mode, actual ID for edit mode
 * - gifts: always present (empty array for create, populated for edit)
 * - deletedGuests: tracks guest IDs to be deleted (edit mode only)
 */
const baseHouseholdFormSchema = baseHouseholdFields.extend({
  householdId: z.string().default(''),
  guestParty: z.array(guestPartyInputSchema).min(1, 'At least one guest is required'),
  gifts: z.array(giftInputSchema).default([]),
  deletedGuests: z.array(z.number()).default([]), // Track deleted guest IDs
})

/**
 * Full form schema with primary contact validation
 * Reuses validation logic from server-side household validators
 */
export const HouseholdFormSchema = baseHouseholdFormSchema.refine(
  hasOnePrimaryContact,
  primaryContactRule
)

// Export types - use output type for react-hook-form (after defaults applied)
// zodResolver handles the input type internally, form values use output type
export type HouseholdFormData = z.output<typeof HouseholdFormSchema>
export type GuestFormData = z.infer<typeof guestPartyInputSchema>
export type GiftFormData = z.infer<typeof giftInputSchema>

/**
 * Helper to get default form values for creating a new household
 * Constructs default form data without validation (validation happens on submit)
 */
type DefaultInviteEvent = { id: string; inviteByDefault?: boolean }

/** Invite map for a newly added guest: events marked "invite by default" start as Invited */
export const getDefaultGuestInvites = (events: DefaultInviteEvent[]): Record<string, string> =>
  Object.fromEntries(
    events.map((event) => [event.id, event.inviteByDefault ? 'Invited' : 'Not Invited'])
  )

export const getDefaultHouseholdFormData = (events: DefaultInviteEvent[]): HouseholdFormData => {
  const invites = getDefaultGuestInvites(events)
  const gifts: GiftFormData[] = []

  events.forEach((event) => {
    gifts.push({
      eventId: event.id,
      thankyou: false,
      description: null,
    })
  })

  // Construct default form data directly
  // Validation will occur on form submission via zodResolver
  return {
    householdId: '',
    address1: null,
    address2: null,
    city: null,
    state: null,
    country: null,
    zipCode: null,
    phone: null,
    email: null,
    notes: null,
    likelihoodOfAttending: null,
    deletedGuests: [],
    gifts,
    guestParty: [
      {
        firstName: '',
        lastName: '',
        email: null,
        phone: null,
        isPrimaryContact: true,
        ageGroup: 'ADULT' as const,
        isTagAlong: false,
        tagIds: [],
        invites,
      },
    ],
  }
}
