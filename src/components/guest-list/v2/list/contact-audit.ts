import type { HouseholdWithGuests } from '~/server/application/dashboard/dashboard.types'

type Guest = HouseholdWithGuests['guests'][number]

export type ContactFilter = 'all' | 'partyNoEmail' | 'guestNoEmail' | 'noAddress' | 'noPhone'

export type AddressStatus = 'complete' | 'partial' | 'missing'

const has = (value: string | null | undefined) => Boolean(value?.trim())

export function addressStatus(household: HouseholdWithGuests): AddressStatus {
  const street = has(household.address1)
  const city = has(household.city)
  const region = has(household.state) || has(household.zipCode)
  if (street && city && region) return 'complete'
  if (!street && !city && !region && !has(household.address2)) return 'missing'
  return 'partial'
}

export const partyHasNoEmail = (household: HouseholdWithGuests) =>
  household.guests.length > 0 && !household.guests.some((g) => has(g.email))

const matchers: Record<
  Exclude<ContactFilter, 'all'>,
  (guest: Guest, household: HouseholdWithGuests) => boolean
> = {
  partyNoEmail: (_g, h) => partyHasNoEmail(h),
  guestNoEmail: (g) => !has(g.email),
  noAddress: (_g, h) => addressStatus(h) !== 'complete',
  noPhone: (g) => !has(g.phone),
}

export function guestMatches(filter: ContactFilter, guest: Guest, household: HouseholdWithGuests) {
  return filter === 'all' || matchers[filter](guest, household)
}

export function contactFilterCounts(households: HouseholdWithGuests[]) {
  const counts = { partyNoEmail: 0, guestNoEmail: 0, noAddress: 0, noPhone: 0 }
  for (const h of households) {
    if (partyHasNoEmail(h)) counts.partyNoEmail++
    if (addressStatus(h) !== 'complete') counts.noAddress++
    for (const g of h.guests) {
      if (!has(g.email)) counts.guestNoEmail++
      if (!has(g.phone)) counts.noPhone++
    }
  }
  return counts
}
