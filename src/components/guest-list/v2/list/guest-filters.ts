import { addressStatus } from '~/components/guest-list/v2/list/contact-audit'
import type { HouseholdWithGuests } from '~/server/application/dashboard/dashboard.types'

type Guest = HouseholdWithGuests['guests'][number]

export type TagFilter =
  | { kind: 'has'; tagId: string }
  | { kind: 'lacks'; tagId: string }
  | { kind: 'untagged' }

export type GuestListFilters = {
  search: string
  rsvp: { eventId: string; rsvpValue: string } | null
  tag: TagFilter | null
  country: string | null
}

export const EMPTY_GUEST_FILTERS: GuestListFilters = {
  search: '',
  rsvp: null,
  tag: null,
  country: null,
}

export const hasActiveGuestFilters = (f: GuestListFilters) =>
  f.search.trim() !== '' || f.rsvp !== null || f.tag !== null || f.country !== null

const tagIds = (guest: Guest) => (guest.guestTags ?? []).map((t) => t.tagId)

function matchesTag(filter: TagFilter, guest: Guest) {
  const ids = tagIds(guest)
  if (filter.kind === 'untagged') return ids.length === 0
  if (filter.kind === 'has') return ids.includes(filter.tagId)
  return !ids.includes(filter.tagId)
}

export function guestRsvp(guest: Guest, eventId: string) {
  return guest.invitations?.find((inv) => inv.eventId === eventId)?.rsvp ?? 'Not Invited'
}

export function guestMatchesFilters(
  filters: GuestListFilters,
  guest: Guest,
  household: HouseholdWithGuests
) {
  if (filters.country && household.country !== filters.country) return false
  if (filters.tag && !matchesTag(filters.tag, guest)) return false
  if (filters.rsvp && guestRsvp(guest, filters.rsvp.eventId) !== filters.rsvp.rsvpValue) {
    return false
  }
  const search = filters.search.trim().toLowerCase()
  if (search) {
    const fullName = `${guest.firstName} ${guest.lastName}`.toLowerCase()
    if (!fullName.includes(search)) return false
  }
  return true
}

/** Households with at least one matching guest; guests are kept whole */
export function filterHouseholds(households: HouseholdWithGuests[], filters: GuestListFilters) {
  if (!hasActiveGuestFilters(filters)) return households
  return households.filter((household) =>
    household.guests.some((guest) => guestMatchesFilters(filters, guest, household))
  )
}

export type GuestRow = { guest: Guest; household: HouseholdWithGuests }

export type GuestSortKey = 'name' | 'household' | 'email' | 'phone' | 'tags' | 'rsvp' | 'address'

export type GuestSort = { key: GuestSortKey; direction: 'ascending' | 'descending' }

const RSVP_ORDER = ['Attending', 'Declined', 'Invited', 'Not Invited']

/** Best RSVP across all of a guest's events, for a one-word summary */
export function rsvpSummary(guest: Guest) {
  return (
    RSVP_ORDER.find((value) => guest.invitations.some((inv) => inv.rsvp === value)) ?? 'Not Invited'
  )
}

const ADDRESS_ORDER = { complete: 0, partial: 1, missing: 2 }

type SortValue = string | number | null

function sortValue(
  { guest, household }: GuestRow,
  key: GuestSortKey,
  householdNumbers: Map<string, number>,
  tagNames: Map<string, string>
): SortValue {
  switch (key) {
    case 'name':
      return `${guest.lastName} ${guest.firstName}`.trim().toLowerCase()
    case 'household':
      return householdNumbers.get(household.id) ?? null
    case 'email':
      return guest.email?.trim().toLowerCase() || null
    case 'phone':
      return guest.phone?.trim() || null
    case 'tags': {
      const names = tagIds(guest)
        .map((id) => tagNames.get(id) ?? '')
        .sort()
        .join(', ')
        .toLowerCase()
      return names || null
    }
    case 'rsvp':
      return RSVP_ORDER.indexOf(rsvpSummary(guest))
    case 'address':
      return ADDRESS_ORDER[addressStatus(household)]
  }
}

/** Stable sort; blank values always go last */
export function sortGuestRows(
  rows: GuestRow[],
  sort: GuestSort | null,
  householdNumbers: Map<string, number>,
  tagNames: Map<string, string> = new Map()
): GuestRow[] {
  if (!sort) return rows
  const direction = sort.direction === 'ascending' ? 1 : -1
  return rows
    .map((row, index) => ({
      row,
      index,
      value: sortValue(row, sort.key, householdNumbers, tagNames),
    }))
    .sort((a, b) => {
      if (a.value === null || b.value === null) {
        if (a.value === b.value) return a.index - b.index
        return a.value === null ? 1 : -1
      }
      const cmp =
        typeof a.value === 'number' && typeof b.value === 'number'
          ? a.value - b.value
          : String(a.value).localeCompare(String(b.value))
      return cmp * direction || a.index - b.index
    })
    .map(({ row }) => row)
}
