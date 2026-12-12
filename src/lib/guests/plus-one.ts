/**
 * An unnamed plus-one is a tag-along guest the couple granted to a household
 * before knowing who it is. It is stored under a placeholder name ("Guest" /
 * "of Jane Smith") so it reads sensibly everywhere names are shown, and the
 * household replaces it with the real name when they RSVP. No schema flag: the
 * placeholder shape is the marker.
 */
type NamedGuest = { firstName: string; lastName: string }

export const PLUS_ONE_FIRST_NAME = 'Guest'
const PLUS_ONE_LAST_NAME_PREFIX = 'of '

export const plusOnePlaceholderName = (host: NamedGuest): NamedGuest => ({
  firstName: PLUS_ONE_FIRST_NAME,
  lastName: `${PLUS_ONE_LAST_NAME_PREFIX}${`${host.firstName} ${host.lastName}`.trim()}`,
})

export const isUnnamedPlusOne = (guest: NamedGuest & { isTagAlong?: boolean | null }): boolean =>
  guest.isTagAlong === true &&
  guest.firstName.trim() === PLUS_ONE_FIRST_NAME &&
  guest.lastName.trim().startsWith(PLUS_ONE_LAST_NAME_PREFIX)
