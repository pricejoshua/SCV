import {
  EMPTY_GUEST_FILTERS,
  filterHouseholds,
  guestMatchesFilters,
  sortGuestRows,
} from '~/components/guest-list/v2/list/guest-filters'
import type { HouseholdWithGuests } from '~/server/application/dashboard/dashboard.types'

type Guest = HouseholdWithGuests['guests'][number]

const guest = (id: number, firstName: string, lastName: string, extra: Partial<Guest> = {}) =>
  ({
    id,
    firstName,
    lastName,
    email: null,
    phone: null,
    guestTags: [],
    invitations: [],
    ...extra,
  }) as unknown as Guest

const household = (id: string, guests: Guest[], extra: Partial<HouseholdWithGuests> = {}) =>
  ({
    id,
    address1: null,
    address2: null,
    city: null,
    state: null,
    zipCode: null,
    country: 'US',
    ...extra,
    guests,
  }) as unknown as HouseholdWithGuests

const ann = guest(1, 'Ann', 'Zed', {
  guestTags: [{ tagId: 't1' }],
  invitations: [{ eventId: 'e1', rsvp: 'Attending' }],
  email: 'ann@x.com',
} as Partial<Guest>)
const bob = guest(2, 'Bob', 'Young', {
  invitations: [{ eventId: 'e1', rsvp: 'Declined' }],
} as Partial<Guest>)
const cal = guest(3, 'Cal', 'Abbot', { guestTags: [{ tagId: 't2' }] } as Partial<Guest>)
const h1 = household('h1', [ann, bob])
const h2 = household('h2', [cal], { country: 'CA', address1: '1 Main', city: 'X', state: 'VA' })

describe('guest list filters', () => {
  it('matches everyone with empty filters', () => {
    expect(guestMatchesFilters(EMPTY_GUEST_FILTERS, bob, h1)).toBe(true)
  })

  it('filters by tag presence, absence, and untagged', () => {
    const has = { ...EMPTY_GUEST_FILTERS, tag: { kind: 'has' as const, tagId: 't1' } }
    const lacks = { ...EMPTY_GUEST_FILTERS, tag: { kind: 'lacks' as const, tagId: 't1' } }
    const untagged = { ...EMPTY_GUEST_FILTERS, tag: { kind: 'untagged' as const } }
    expect([ann, bob].map((g) => guestMatchesFilters(has, g, h1))).toEqual([true, false])
    expect([ann, bob].map((g) => guestMatchesFilters(lacks, g, h1))).toEqual([false, true])
    expect(guestMatchesFilters(untagged, bob, h1)).toBe(true)
    expect(guestMatchesFilters(untagged, cal, h2)).toBe(false)
  })

  it('combines search, rsvp, and country on the same guest', () => {
    const f = {
      ...EMPTY_GUEST_FILTERS,
      search: 'ann z',
      rsvp: { eventId: 'e1', rsvpValue: 'Attending' },
    }
    expect(guestMatchesFilters(f, ann, h1)).toBe(true)
    expect(guestMatchesFilters({ ...f, search: 'bob' }, bob, h1)).toBe(false)
    expect(guestMatchesFilters({ ...EMPTY_GUEST_FILTERS, country: 'CA' }, cal, h2)).toBe(true)
    expect(guestMatchesFilters({ ...EMPTY_GUEST_FILTERS, country: 'CA' }, ann, h1)).toBe(false)
  })

  it('treats a missing invitation as Not Invited', () => {
    const f = { ...EMPTY_GUEST_FILTERS, rsvp: { eventId: 'e1', rsvpValue: 'Not Invited' } }
    expect(guestMatchesFilters(f, cal, h2)).toBe(true)
    expect(guestMatchesFilters(f, ann, h1)).toBe(false)
  })

  it('keeps whole households that have at least one match', () => {
    const f = { ...EMPTY_GUEST_FILTERS, tag: { kind: 'has' as const, tagId: 't1' } }
    const result = filterHouseholds([h1, h2], f)
    expect(result).toEqual([h1])
    expect(result[0]?.guests).toHaveLength(2)
  })
})

describe('sortGuestRows', () => {
  const rows = [
    { guest: ann, household: h1 },
    { guest: bob, household: h1 },
    { guest: cal, household: h2 },
  ]
  const numbers = new Map([
    ['h1', 2],
    ['h2', 1],
  ])
  const names = (r: typeof rows) => r.map((x) => x.guest.firstName)

  it('sorts by last name then first name', () => {
    expect(names(sortGuestRows(rows, { key: 'name', direction: 'ascending' }, numbers))).toEqual([
      'Cal',
      'Bob',
      'Ann',
    ])
    expect(names(sortGuestRows(rows, { key: 'name', direction: 'descending' }, numbers))).toEqual([
      'Ann',
      'Bob',
      'Cal',
    ])
  })

  it('sorts by household number and keeps blanks last', () => {
    expect(
      names(sortGuestRows(rows, { key: 'household', direction: 'ascending' }, numbers))
    ).toEqual(['Cal', 'Ann', 'Bob'])
    expect(names(sortGuestRows(rows, { key: 'email', direction: 'descending' }, numbers))[0]).toBe(
      'Ann'
    )
    expect(names(sortGuestRows(rows, { key: 'email', direction: 'ascending' }, numbers))[0]).toBe(
      'Ann'
    )
  })

  it('does not mutate the input', () => {
    sortGuestRows(rows, { key: 'name', direction: 'ascending' }, numbers)
    expect(names(rows)).toEqual(['Ann', 'Bob', 'Cal'])
  })
})
