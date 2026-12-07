/**
 * Household Domain - Validators
 *
 * Zod schemas for validating household-related inputs.
 */

import { z } from 'zod'

import { optionalEmailSchema } from '~/lib/email/optional-email'
import { optionalPhoneSchema } from '~/lib/phone/phone-validator'
import { guestPartySchema } from '~/server/domains/guest/guest.validator'

/**
 * Re-export guest party schema for convenience
 * (Canonical definition is in guest.validator.ts)
 */
export const guestPartyInputSchema = guestPartySchema

/**
 * Schema for gift input
 */
export const giftInputSchema = z.object({
  eventId: z.string(),
  thankyou: z.boolean(),
  description: z.string().optional().nullish(),
})

/**
 * Base household fields (address, contact info, notes)
 * Shared across create, update, and form schemas
 */
export const baseHouseholdFields = z.object({
  address1: z.string().nullish().optional(),
  address2: z.string().nullish().optional(),
  city: z.string().nullish().optional(),
  state: z.string().nullish().optional(),
  country: z.string().nullish().optional(),
  zipCode: z.string().nullish().optional(),
  phone: optionalPhoneSchema,
  email: optionalEmailSchema('Not a valid email'),
  notes: z.string().nullish().optional(),
  likelihoodOfAttending: z.number().int().min(1).max(5).nullish().optional(),
})

type GuestPartyRuleInput = {
  guestParty: Array<{ isTagAlong?: boolean; isPrimaryContact?: boolean; email?: string | null }>
}

/** Exactly one non-tag-along guest must be the primary contact */
export const hasOnePrimaryContact = (data: GuestPartyRuleInput) =>
  data.guestParty.filter((guest) => !guest.isTagAlong && guest.isPrimaryContact).length === 1

export const primaryContactRule = {
  message: 'Exactly one guest must be marked as primary contact',
  path: ['guestParty'],
}

/** At least one guest in the party must have an email */
export const hasPartyEmail = (data: GuestPartyRuleInput) =>
  data.guestParty.some((guest) => !!guest.email)

export const partyEmailRule = {
  message: 'At least one guest in the party needs an email',
  path: ['guestParty'],
}

const householdWithGuestsFields = baseHouseholdFields.extend({
  guestParty: z.array(guestPartyInputSchema).min(1, 'At least one guest is required'),
})

/**
 * Schema for creating a household (manual add form)
 */
export const createHouseholdSchema = householdWithGuestsFields
  .refine(hasOnePrimaryContact, primaryContactRule)
  .refine(hasPartyEmail, partyEmailRule)

/**
 * CSV-imported household: the email rule is not enforced here, since one
 * email-less row would otherwise reject the whole import.
 */
export const importedHouseholdSchema = householdWithGuestsFields.refine(
  hasOnePrimaryContact,
  primaryContactRule
)

/**
 * Schema for updating a household
 */
export const updateHouseholdSchema = baseHouseholdFields
  .extend({
    householdId: z.string().min(1, 'Household ID is required'),
    guestParty: z.array(guestPartyInputSchema).min(1, 'At least one guest is required'),
    deletedGuests: z.array(z.number()).optional(),
    gifts: z.array(giftInputSchema),
  })
  .refine(hasOnePrimaryContact, primaryContactRule)
  .refine(hasPartyEmail, partyEmailRule)

/**
 * Schema for deleting a household
 */
export const deleteHouseholdSchema = z.object({
  householdId: z.string().min(1, 'Household ID is required'),
})

/**
 * Schema for searching households
 */
export const searchHouseholdSchema = z.object({
  searchText: z.string().min(2, { message: 'Search input should be minimum 2 characters' }),
})

/**
 * Schema for searching households from the public guest-facing RSVP flow.
 * Scoped to a wedding via the website's subUrl since the guest is unauthenticated.
 */
export const publicSearchHouseholdSchema = z.object({
  subUrl: z.string().min(1, { message: 'Wedding website is required' }),
  searchText: z.string().min(2, { message: 'Search input should be minimum 2 characters' }),
})

/**
 * Schema for household ID parameter
 */
export const householdIdSchema = z.object({
  householdId: z.string().min(1, 'Household ID is required'),
})

/**
 * Schema for bulk creating multiple households (CSV import)
 */
export const bulkCreateHouseholdsSchema = z.object({
  households: z
    .array(importedHouseholdSchema)
    .min(1, 'At least one household is required')
    .max(500, 'Cannot import more than 500 households at once'),
})

// Export inferred types
export type GuestPartyInputSchemaInput = z.infer<typeof guestPartyInputSchema>
export type GiftInputSchemaInput = z.infer<typeof giftInputSchema>
export type CreateHouseholdSchemaInput = z.infer<typeof createHouseholdSchema>
export type UpdateHouseholdSchemaInput = z.infer<typeof updateHouseholdSchema>
export type DeleteHouseholdSchemaInput = z.infer<typeof deleteHouseholdSchema>
export type SearchHouseholdSchemaInput = z.infer<typeof searchHouseholdSchema>
export type PublicSearchHouseholdSchemaInput = z.infer<typeof publicSearchHouseholdSchema>
export type HouseholdIdSchemaInput = z.infer<typeof householdIdSchema>
export type BulkCreateHouseholdsSchemaInput = z.infer<typeof bulkCreateHouseholdsSchema>
