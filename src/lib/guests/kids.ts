/**
 * Kids. The couple tags a parent "Can Bring Kids" to let the household bring
 * its children without knowing ahead of time whether or how many will come.
 * At RSVP an attending tagged guest can list any number of kids; each becomes
 * a child tag-along in the household. The tag is matched by name, so renaming
 * it turns the feature off.
 */
type TaggedGuest = {
  id: number
  isTagAlong: boolean
  ageGroup?: string | null
  guestTagAssignments?: Array<{ guestTag?: { name: string } | null }>
}

const KIDS_TAG_NAMES = new Set([
  'canbringkids',
  'bringkids',
  'bringingkids',
  'kidswelcome',
  'pluskids',
])

export const MAX_KIDS_PER_RSVP = 10

export const isKidsTagName = (name: string): boolean => {
  const trimmed = name.trim()
  return (
    trimmed.toLowerCase() === '+kids' ||
    KIDS_TAG_NAMES.has(trimmed.toLowerCase().replace(/[^a-z]/g, ''))
  )
}

export const isChildAgeGroup = (ageGroup: string | null | undefined): boolean =>
  ageGroup === 'CHILD' || ageGroup === 'INFANT' || ageGroup === 'TEEN'

export const hasKidsTag = (guest: TaggedGuest): boolean =>
  !guest.isTagAlong &&
  (guest.guestTagAssignments ?? []).some(
    (assignment) => !!assignment.guestTag && isKidsTagName(assignment.guestTag.name)
  )

/** Child tag-alongs, i.e. kids the household already said are coming. */
export const isKidTagAlong = (guest: TaggedGuest): boolean =>
  guest.isTagAlong && isChildAgeGroup(guest.ageGroup)

/**
 * The guest who stands for the household's kids grant: the lowest-id tagged
 * guest among those given (pass only attending guests to pick an attending one).
 * Tagging both parents never doubles anything.
 */
export const kidsHostId = (guests: TaggedGuest[]): number | undefined =>
  guests
    .filter(hasKidsTag)
    .map((guest) => guest.id)
    .sort((a, b) => a - b)[0]
