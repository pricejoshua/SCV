/**
 * Plus-ones. The couple tags a guest "Plus One" to let them bring someone; at
 * RSVP that guest can name their +1, which adds a tag-along to the household.
 * The tag is matched by name, so renaming it turns the feature off.
 *
 * A tag-along may also carry a placeholder name ("Guest" / "of Jane Smith") when
 * the couple adds an unnamed slot by hand; the household fills it in at RSVP.
 */
import { isKidTagAlong } from '~/lib/guests/kids'

type NamedGuest = { firstName: string; lastName: string }

type TaggedGuest = {
  id: number
  isTagAlong: boolean
  ageGroup?: string | null
  guestTagAssignments?: Array<{ guestTag?: { name: string } | null }>
}

const PLACEHOLDER_FIRST_NAME = 'Guest'
const PLACEHOLDER_LAST_NAME_PREFIX = 'of '

export const isUnnamedPlusOne = (guest: NamedGuest & { isTagAlong?: boolean | null }): boolean =>
  guest.isTagAlong === true &&
  guest.firstName.trim() === PLACEHOLDER_FIRST_NAME &&
  guest.lastName.trim().startsWith(PLACEHOLDER_LAST_NAME_PREFIX)

export const isPlusOneTagName = (name: string): boolean => {
  const trimmed = name.trim()
  return trimmed === '+1' || trimmed.toLowerCase().replace(/[^a-z]/g, '') === 'plusone'
}

export const hasPlusOneTag = (guest: TaggedGuest): boolean =>
  !guest.isTagAlong &&
  (guest.guestTagAssignments ?? []).some(
    (assignment) => !!assignment.guestTag && isPlusOneTagName(assignment.guestTag.name)
  )

/**
 * Guests in a household who may still add a +1. Each tagged guest gets one
 * slot; tag-alongs already in the household use up slots in guest-id order, so
 * a household that already brought its +1 isn't offered another. Kids added
 * under a "Can Bring Kids" tag are child tag-alongs and don't use up slots.
 */
export const plusOneEligibleHostIds = (guests: TaggedGuest[]): number[] => {
  const usedSlots = guests.filter((guest) => guest.isTagAlong && !isKidTagAlong(guest)).length
  return guests
    .filter(hasPlusOneTag)
    .map((guest) => guest.id)
    .sort((a, b) => a - b)
    .slice(usedSlots)
}
