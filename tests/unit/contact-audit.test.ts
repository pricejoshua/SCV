import {
  addressStatus,
  contactFilterCounts,
  guestMatches,
} from '~/components/guest-list/v2/list/contact-audit'
import type { HouseholdWithGuests } from '~/server/application/dashboard/dashboard.types'

const guest = (email: string | null, phone: string | null = null) =>
  ({ email, phone }) as HouseholdWithGuests['guests'][number]

const household = (
  guests: HouseholdWithGuests['guests'],
  addr: Partial<Record<'address1' | 'address2' | 'city' | 'state' | 'zipCode', string>> = {}
) =>
  ({
    address1: null,
    address2: null,
    city: null,
    state: null,
    zipCode: null,
    country: 'US',
    ...addr,
    guests,
  }) as unknown as HouseholdWithGuests

describe('contact audit', () => {
  it('flags a party only when nobody in it has an email', () => {
    const none = household([guest(null), guest('  ')])
    const some = household([guest(null), guest('a@b.c')])
    expect(
      guestMatches('partyNoEmail', none.guests[0] as HouseholdWithGuests['guests'][number], none)
    ).toBe(true)
    expect(
      guestMatches('partyNoEmail', some.guests[0] as HouseholdWithGuests['guests'][number], some)
    ).toBe(false)
    expect(
      guestMatches('guestNoEmail', some.guests[0] as HouseholdWithGuests['guests'][number], some)
    ).toBe(true)
  })

  it('grades mailing addresses', () => {
    expect(addressStatus(household([]))).toBe('missing')
    expect(addressStatus(household([], { city: 'Dallas' }))).toBe('partial')
    expect(
      addressStatus(household([], { address1: '1 Main', city: 'Dallas', zipCode: '75201' }))
    ).toBe('complete')
  })

  it('counts parties for party-level filters and people for person-level ones', () => {
    const counts = contactFilterCounts([
      household([guest(null), guest(null, '+15555550100')]),
      household([guest('a@b.c')], { address1: '1 Main', city: 'Dallas', state: 'TX' }),
    ])
    expect(counts).toEqual({ partyNoEmail: 1, guestNoEmail: 2, noAddress: 1, noPhone: 2 })
  })
})
