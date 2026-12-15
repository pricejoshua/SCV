import { type Dispatch, type SetStateAction, useMemo, useState } from 'react'
import { FaMagnifyingGlass } from 'react-icons/fa6'
import { IoIosArrowDown, IoMdCheckmark } from 'react-icons/io'
import { sharedStyles } from '~/app/utils/shared-styles'
import type { Event } from '~/app/utils/shared-types'
import {
  EMPTY_GUEST_FILTERS,
  type GuestListFilters,
  hasActiveGuestFilters,
  type TagFilter,
} from '~/components/guest-list/v2/list/guest-filters'
import { useOuterClick } from '~/components/hooks'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import type { HouseholdWithGuests } from '~/server/application/dashboard/dashboard.types'
import { api } from '~/trpc/react'

type TSelectedRsvpFilter = {
  eventId: string
  rsvpValue: string
}

type GuestSearchFilterProps = {
  households: HouseholdWithGuests[]
  filters: GuestListFilters
  onFiltersChange: Dispatch<SetStateAction<GuestListFilters>>
  events: Event[]
  selectedEventId: string
}

const sameTagFilter = (a: TagFilter | null, b: TagFilter) =>
  a !== null &&
  a.kind === b.kind &&
  (a.kind === 'untagged' || (b.kind !== 'untagged' && a.tagId === b.tagId))

export default function GuestSearchFilter({
  households,
  filters,
  onFiltersChange,
  events,
  selectedEventId,
}: GuestSearchFilterProps) {
  const [showInvitationDropdown, setShowInvitationDropdown] = useState(false)
  const [showTagDropdown, setShowTagDropdown] = useState(false)
  const [showCountryDropdown, setShowCountryDropdown] = useState(false)

  const invitationFilterRef = useOuterClick(() => setShowInvitationDropdown(false))
  const tagFilterRef = useOuterClick(() => setShowTagDropdown(false))
  const countryFilterRef = useOuterClick(() => setShowCountryDropdown(false))

  const { data: allTags = [] } = api.guestTag.getAll.useQuery()

  const availableCountries = useMemo(() => {
    const countrySet = new Set<string>()
    for (const household of households) {
      if (household.country) countrySet.add(household.country)
    }
    return Array.from(countrySet).sort()
  }, [households])

  const eventsToMap =
    selectedEventId === 'all' ? events : [events.find((event) => event.id === selectedEventId)]

  const patch = (next: Partial<GuestListFilters>) =>
    onFiltersChange((previous) => ({ ...previous, ...next }))

  const selectedRsvpFilter = filters.rsvp
  const selectedTagFilter = filters.tag
  const selectedCountryFilter = filters.country
  const searchInput = filters.search

  const filterHouseholdsBySearch = (search: string) => patch({ search })

  const filterHouseholdsByInvitation = (rsvp: TSelectedRsvpFilter) => {
    setShowInvitationDropdown(false)
    patch({ rsvp })
  }

  const filterHouseholdsByTag = (tag: TagFilter) => {
    setShowTagDropdown(false)
    patch({ tag })
  }

  const filterHouseholdsByCountry = (country: string) => {
    setShowCountryDropdown(false)
    patch({ country })
  }

  const hasActiveFilters = hasActiveGuestFilters(filters)

  const clearAllFilters = () => onFiltersChange(EMPTY_GUEST_FILTERS)

  const tagName = (tagId: string) => allTags.find((t) => t.id === tagId)?.name ?? tagId
  const selectedTagLabel =
    selectedTagFilter === null
      ? null
      : selectedTagFilter.kind === 'untagged'
        ? 'No tags'
        : selectedTagFilter.kind === 'has'
          ? tagName(selectedTagFilter.tagId)
          : `Not ${tagName(selectedTagFilter.tagId)}`
  const selectedEventName =
    selectedRsvpFilter === null
      ? null
      : events.find((event) => event.id === selectedRsvpFilter.eventId)?.name

  return (
    <div className='flex flex-col gap-2'>
      <div className='flex flex-wrap items-center gap-3'>
        <div className='relative flex items-center'>
          <Input
            id='search-guests-input'
            className='w-64 pr-12 font-sans text-sm'
            placeholder='Find guests'
            value={searchInput}
            onChange={(e) => filterHouseholdsBySearch(e.target.value)}
          />
          <div className='absolute right-0 flex h-full w-12 items-center justify-center rounded-r-md bg-primary'>
            <FaMagnifyingGlass className='text-primary-foreground' size={18} />
          </div>
        </div>

        <div ref={invitationFilterRef}>
          <div className='relative'>
            <Button
              variant='outline'
              onClick={() => setShowInvitationDropdown((prev) => !prev)}
              className='w-48 justify-between font-sans text-sm normal-case tracking-normal'
            >
              {selectedRsvpFilter === null ? (
                <span>RSVP Status</span>
              ) : (
                <div className='flex items-center gap-1.5'>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${sharedStyles.getRSVPcolor(
                      selectedRsvpFilter.rsvpValue
                    )}`}
                  />
                  <span className='truncate'>{selectedRsvpFilter.rsvpValue}</span>
                </div>
              )}
              <IoIosArrowDown size={16} />
            </Button>
            {showInvitationDropdown && (
              <div className='absolute top-full left-0 z-10 mt-1 max-h-64 w-48 overflow-auto rounded-md border bg-popover p-3 shadow-md'>
                {eventsToMap?.map(
                  (event) =>
                    event && (
                      <div
                        key={event.id}
                        className='mb-4 flex flex-col border-b pb-2 last:mb-0 last:border-0'
                      >
                        <h5 className='mb-2 font-medium text-muted-foreground text-xs uppercase'>
                          {event.name}
                        </h5>
                        {['Not Invited', 'Invited', 'Attending', 'Declined'].map((rsvp) => (
                          <InvitationOption
                            key={rsvp}
                            rsvpValue={rsvp}
                            eventId={event.id}
                            filterHouseholdsByInvitation={filterHouseholdsByInvitation}
                            isSelected={
                              event.id === selectedRsvpFilter?.eventId &&
                              rsvp === selectedRsvpFilter?.rsvpValue
                            }
                          />
                        ))}
                      </div>
                    )
                )}
              </div>
            )}
          </div>
        </div>

        <div ref={tagFilterRef}>
          <div className='relative'>
            <Button
              variant='outline'
              onClick={() => setShowTagDropdown((prev) => !prev)}
              className='w-44 justify-between font-sans text-sm normal-case tracking-normal'
            >
              {selectedTagLabel === null ? (
                <span>Guest Tag</span>
              ) : (
                <span className='truncate'>{selectedTagLabel}</span>
              )}
              <IoIosArrowDown size={16} />
            </Button>
            {showTagDropdown && (
              <div className='absolute top-full left-0 z-10 mt-1 max-h-80 w-56 overflow-auto rounded-md border bg-popover p-1 shadow-md'>
                <TagOption
                  label='No tags'
                  isSelected={sameTagFilter(selectedTagFilter, { kind: 'untagged' })}
                  onClick={() => filterHouseholdsByTag({ kind: 'untagged' })}
                />
                {allTags.length === 0 ? (
                  <p className='px-2 py-1.5 text-muted-foreground text-sm'>No tags found</p>
                ) : (
                  (['has', 'lacks'] as const).map((kind) => (
                    <div key={kind} className='mt-1 border-t pt-1'>
                      <h5 className='px-2 py-1 font-medium text-muted-foreground text-xs uppercase'>
                        {kind === 'has' ? 'Has tag' : "Doesn't have tag"}
                      </h5>
                      {allTags.map((tag) => (
                        <TagOption
                          key={tag.id}
                          label={tag.name}
                          isSelected={sameTagFilter(selectedTagFilter, { kind, tagId: tag.id })}
                          onClick={() => filterHouseholdsByTag({ kind, tagId: tag.id })}
                        />
                      ))}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <div ref={countryFilterRef}>
          <div className='relative'>
            <Button
              variant='outline'
              onClick={() => setShowCountryDropdown((prev) => !prev)}
              className='w-40 justify-between font-sans text-sm normal-case tracking-normal'
            >
              {selectedCountryFilter === null ? (
                <span>Country</span>
              ) : (
                <span className='truncate'>{selectedCountryFilter}</span>
              )}
              <IoIosArrowDown size={16} />
            </Button>
            {showCountryDropdown && (
              <div className='absolute top-full left-0 z-10 mt-1 max-h-64 w-40 overflow-auto rounded-md border bg-popover p-1 shadow-md'>
                {availableCountries.length === 0 ? (
                  <p className='px-2 py-1.5 text-muted-foreground text-sm'>No countries found</p>
                ) : (
                  availableCountries.map((country) => (
                    <button
                      key={country}
                      type='button'
                      className='flex w-full cursor-pointer items-center justify-between rounded-sm p-2 text-sm transition-colors hover:bg-accent'
                      onClick={() => filterHouseholdsByCountry(country)}
                    >
                      <span>{country}</span>
                      {selectedCountryFilter === country && (
                        <IoMdCheckmark size={16} className='text-primary' />
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {hasActiveFilters && (
          <Button
            variant='ghost'
            size='sm'
            className='font-sans text-primary text-sm normal-case tracking-normal'
            onClick={clearAllFilters}
          >
            Clear
          </Button>
        )}
      </div>

      {hasActiveFilters ? (
        <div className='flex flex-wrap items-center gap-2'>
          {searchInput ? (
            <button
              type='button'
              className='rounded-full border border-border bg-muted px-2.5 py-1 text-xs'
              onClick={() => filterHouseholdsBySearch('')}
            >
              Search: {searchInput} ×
            </button>
          ) : null}
          {selectedRsvpFilter ? (
            <button
              type='button'
              className='rounded-full border border-border bg-muted px-2.5 py-1 text-xs'
              onClick={() => patch({ rsvp: null })}
            >
              RSVP: {selectedRsvpFilter.rsvpValue}
              {selectedEventName ? ` (${selectedEventName})` : ''} ×
            </button>
          ) : null}
          {selectedTagFilter ? (
            <button
              type='button'
              className='rounded-full border border-border bg-muted px-2.5 py-1 text-xs'
              onClick={() => patch({ tag: null })}
            >
              Tag: {selectedTagLabel} ×
            </button>
          ) : null}
          {selectedCountryFilter ? (
            <button
              type='button'
              className='rounded-full border border-border bg-muted px-2.5 py-1 text-xs'
              onClick={() => patch({ country: null })}
            >
              Country: {selectedCountryFilter} ×
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

type InvitationOptionProps = {
  rsvpValue: string
  eventId: string
  filterHouseholdsByInvitation: (filter: TSelectedRsvpFilter) => void
  isSelected: boolean
}

const InvitationOption = ({
  rsvpValue,
  eventId,
  filterHouseholdsByInvitation,
  isSelected,
}: InvitationOptionProps) => {
  return (
    <button
      type='button'
      className='flex w-full cursor-pointer items-center justify-between rounded-sm p-2 text-sm transition-colors hover:bg-accent'
      onClick={() => filterHouseholdsByInvitation({ eventId, rsvpValue })}
    >
      <div className='flex items-center gap-1.5'>
        <span className={`h-1.5 w-1.5 rounded-full ${sharedStyles.getRSVPcolor(rsvpValue)}`} />
        <span>{rsvpValue}</span>
      </div>
      {isSelected && <IoMdCheckmark size={16} className='text-primary' />}
    </button>
  )
}

const TagOption = ({
  label,
  isSelected,
  onClick,
}: Readonly<{ label: string; isSelected: boolean; onClick: () => void }>) => (
  <button
    type='button'
    className='flex w-full cursor-pointer items-center justify-between rounded-sm p-2 text-sm transition-colors hover:bg-accent'
    onClick={onClick}
  >
    <span>{label}</span>
    {isSelected && <IoMdCheckmark size={16} className='text-primary' />}
  </button>
)
