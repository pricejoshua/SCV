'use client'

import { memo, useCallback, useMemo, useState } from 'react'
import {
  type AddressStatus,
  addressStatus,
  type ContactFilter,
  contactFilterCounts,
  guestMatches,
} from '~/components/guest-list/v2/list/contact-audit'
import { Badge } from '~/components/ui/badge'
import type { HouseholdWithGuests } from '~/server/application/dashboard/dashboard.types'

type TagMap = Map<string, { id: string; name: string; color?: string | null }>

type GuestIndividualTableProps = {
  households: HouseholdWithGuests[]
  householdNumberMap: Map<string, number>
  onSelectHousehold: (household: HouseholdWithGuests) => void
  selectedHouseholdId?: string
  allTags?: Array<{ id: string; name: string; color?: string | null }>
  showContactFilters?: boolean
}

const thClass =
  'px-4 py-3 text-left font-mono text-[0.58rem] text-foreground/55 uppercase tracking-widest'

export const GuestIndividualTable = memo(function GuestIndividualTable({
  households,
  householdNumberMap,
  onSelectHousehold,
  selectedHouseholdId,
  allTags = [],
  showContactFilters = false,
}: Readonly<GuestIndividualTableProps>) {
  const tagMap: TagMap = useMemo(() => new Map(allTags.map((t) => [t.id, t])), [allTags])
  const [contactFilter, setContactFilter] = useState<ContactFilter>('all')
  const activeFilter: ContactFilter = showContactFilters ? contactFilter : 'all'
  const counts = useMemo(() => contactFilterCounts(households), [households])

  const rows = useMemo(
    () =>
      households.flatMap((household) =>
        household.guests
          .filter((guest) => guestMatches(activeFilter, guest, household))
          .map((guest) => ({ guest, household }))
      ),
    [households, activeFilter]
  )
  const totalGuests = useMemo(
    () => households.reduce((n, h) => n + h.guests.length, 0),
    [households]
  )
  const matchedParties = useMemo(() => new Set(rows.map((r) => r.household.id)).size, [rows])

  const filterOptions: Array<{ value: ContactFilter; label: string; count?: string }> = [
    { value: 'all', label: 'Everyone' },
    {
      value: 'partyNoEmail',
      label: 'Party has no email',
      count: plural(counts.partyNoEmail, 'party', 'parties'),
    },
    {
      value: 'guestNoEmail',
      label: 'No email',
      count: plural(counts.guestNoEmail, 'person', 'people'),
    },
    {
      value: 'noAddress',
      label: 'Address missing/incomplete',
      count: plural(counts.noAddress, 'party', 'parties'),
    },
    { value: 'noPhone', label: 'No phone', count: plural(counts.noPhone, 'person', 'people') },
  ]

  return (
    <div className='space-y-3'>
      {showContactFilters ? (
        <div className='flex flex-col gap-2'>
          <fieldset
            className='m-0 flex flex-wrap gap-2 border-0 p-0'
            aria-label='Filter by missing contact info'
          >
            {filterOptions.map((option) => (
              <button
                key={option.value}
                type='button'
                aria-pressed={contactFilter === option.value}
                onClick={() => setContactFilter(option.value)}
                className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                  contactFilter === option.value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground/70 hover:bg-muted/50'
                }`}
              >
                {option.label}
                {option.count ? <span className='ml-1.5 opacity-70'>· {option.count}</span> : null}
              </button>
            ))}
          </fieldset>
          {activeFilter !== 'all' ? (
            <span className='text-muted-foreground text-xs'>
              Showing {plural(rows.length, 'person', 'people')} in{' '}
              {plural(matchedParties, 'party', 'parties')} (of {totalGuests} people)
            </span>
          ) : null}
        </div>
      ) : null}
      {rows.length === 0 ? (
        <p className='rounded-md border border-border px-4 py-6 text-center text-muted-foreground text-sm'>
          Nobody is missing this info.
        </p>
      ) : (
        <div className='overflow-x-auto rounded-md border border-border'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-border border-b bg-muted/40'>
                <th className={thClass}>Person</th>
                <th className={thClass}>Household</th>
                <th className={thClass}>Email</th>
                <th className={thClass}>Phone</th>
                <th className={thClass}>Tags</th>
                <th className={thClass}>RSVP</th>
                <th className={thClass}>Mailing Address</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ guest, household }) => (
                <GuestTableRow
                  key={guest.id}
                  guest={guest}
                  household={household}
                  householdNumber={householdNumberMap.get(household.id) ?? 0}
                  isSelected={selectedHouseholdId === household.id}
                  onSelectHousehold={onSelectHousehold}
                  tagMap={tagMap}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
})

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

const addressLabel: Record<AddressStatus, { text: string; className: string }> = {
  complete: { text: 'Complete', className: 'font-medium text-success' },
  partial: { text: 'Incomplete', className: 'font-medium text-amber-600' },
  missing: { text: 'Missing', className: 'font-medium text-destructive' },
}

type GuestTableRowProps = {
  guest: HouseholdWithGuests['guests'][number]
  household: HouseholdWithGuests
  householdNumber: number
  isSelected: boolean
  onSelectHousehold: (household: HouseholdWithGuests) => void
  tagMap: TagMap
}

const GuestTableRow = memo(function GuestTableRow({
  guest,
  household,
  householdNumber,
  isSelected,
  onSelectHousehold,
  tagMap,
}: Readonly<GuestTableRowProps>) {
  const guestTags = (guest.guestTags ?? [])
    .map((gt) => tagMap.get(gt.tagId))
    .filter((t): t is NonNullable<typeof t> => t !== undefined)

  const handleClick = useCallback(() => {
    onSelectHousehold(household)
  }, [household, onSelectHousehold])

  const guestName = `${guest.firstName} ${guest.lastName}`.trim()
  const address = addressLabel[addressStatus(household)]
  const rsvpSummary = guest.invitations.some((invitation) => invitation.rsvp === 'Attending')
    ? 'Attending'
    : guest.invitations.some((invitation) => invitation.rsvp === 'Declined')
      ? 'Declined'
      : guest.invitations.some((invitation) => invitation.rsvp === 'Invited')
        ? 'Invited'
        : 'Not Invited'

  return (
    <tr
      onClick={handleClick}
      className={`cursor-pointer border-border border-b transition-colors last:border-0 hover:bg-muted/30 ${
        isSelected ? 'bg-primary/5' : ''
      }`}
    >
      <td className='px-4 py-3 font-medium text-foreground'>{guestName}</td>
      <td className='px-4 py-3'>
        <span className='font-mono text-foreground/60 text-xs'>#{householdNumber}</span>
      </td>
      <td className='px-4 py-3 text-foreground/70'>
        {guest.email ?? <span className='font-medium text-amber-600'>No email</span>}
      </td>
      <td className='px-4 py-3 text-foreground/70'>
        {guest.phone ?? <span className='text-foreground/35'>—</span>}
      </td>
      <td className='px-4 py-3'>
        {guestTags.length > 0 ? (
          <div className='flex flex-wrap gap-1'>
            {guestTags.map((tag) => (
              <Badge
                key={tag.id}
                variant='outline'
                className='border-foreground/15 bg-foreground/[0.04] text-[0.58rem] text-foreground/70 uppercase tracking-wider'
              >
                {tag.name}
              </Badge>
            ))}
          </div>
        ) : (
          <span className='text-foreground/35'>—</span>
        )}
      </td>
      <td className='px-4 py-3'>
        <Badge variant='outline'>{rsvpSummary}</Badge>
      </td>
      <td className='px-4 py-3'>
        <span className={address.className}>{address.text}</span>
      </td>
    </tr>
  )
})
