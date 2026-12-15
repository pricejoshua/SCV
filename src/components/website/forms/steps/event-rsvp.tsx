'use client'

import { useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'
import { AiOutlineCalendar } from 'react-icons/ai'
import { IoIosCheckmarkCircleOutline } from 'react-icons/io'
import { formatDateStandard } from '~/app/utils/helpers'
import type { Event, Guest, RsvpFormResponse, StepFormProps } from '~/app/utils/shared-types'
import {
  type PlusOneName,
  useRsvpForm,
  useUpdateRsvpForm,
} from '~/components/contexts/rsvp-form-context'
import { upsertRsvpResponses } from '~/components/website/forms/rsvp-state'
import { hasKidsTag, isKidTagAlong, MAX_KIDS_PER_RSVP } from '~/lib/guests/kids'
import { isUnnamedPlusOne, plusOneEligibleHostIds } from '~/lib/guests/plus-one'

const isComplete = (name: PlusOneName | undefined) =>
  !!name && name.firstName.trim().length > 0 && name.lastName.trim().length > 0

const trimName = (name: PlusOneName): PlusOneName => ({
  firstName: name.firstName.trim(),
  lastName: name.lastName.trim(),
})

interface EventRsvpFormProps extends StepFormProps {
  event: Event
  invitedGuests: Guest[]
}

export default function EventRsvpForm({
  goNext,
  goBack,
  event,
  invitedGuests,
}: EventRsvpFormProps) {
  const tCommon = useTranslations('common')
  const t = useTranslations('rsvp')
  const rsvpFormData = useRsvpForm()
  const updateRsvpForm = useUpdateRsvpForm()
  const existingResponsesForEvent = useMemo(() => {
    return rsvpFormData.rsvpResponses.filter((response) => response.eventId === event.id)
  }, [rsvpFormData.rsvpResponses, event.id])
  const [rsvpResponsesByGuestId, setRsvpResponsesByGuestId] = useState<
    Record<number, RsvpFormResponse>
  >(() => {
    return existingResponsesForEvent.reduce<Record<number, RsvpFormResponse>>((acc, response) => {
      acc[response.guestId] = response
      return acc
    }, {})
  })
  const eventResponses = invitedGuests
    .map((guest) => rsvpResponsesByGuestId[guest.id])
    .filter((response): response is RsvpFormResponse => response !== undefined)
  // Tag-alongs (plus-ones) are named by the household when they're attending.
  // An unnamed slot starts blank; one the couple already named starts filled in.
  const [plusOneNames, setPlusOneNames] = useState<Record<number, PlusOneName>>(() =>
    Object.fromEntries(
      invitedGuests
        .filter((guest) => guest.isTagAlong)
        .map((guest) => [
          guest.id,
          rsvpFormData.plusOneNames?.[guest.id] ??
            (isUnnamedPlusOne(guest)
              ? { firstName: '', lastName: '' }
              : { firstName: guest.firstName, lastName: guest.lastName }),
        ])
    )
  )
  const attendingPlusOneIds = invitedGuests
    .filter((guest) => guest.isTagAlong && rsvpResponsesByGuestId[guest.id]?.rsvp === 'Attending')
    .map((guest) => guest.id)
  // "Plus One"-tagged guests may bring someone new; shared across event steps.
  const eligibleHostIds = useMemo(
    () => new Set(plusOneEligibleHostIds(rsvpFormData.selectedHousehold?.guests ?? [])),
    [rsvpFormData.selectedHousehold]
  )
  const [newPlusOnes, setNewPlusOnes] = useState<Record<number, PlusOneName>>(
    () => rsvpFormData.newPlusOnes ?? {}
  )
  const attendingHostIds = invitedGuests
    .filter(
      (guest) =>
        eligibleHostIds.has(guest.id) && rsvpResponsesByGuestId[guest.id]?.rsvp === 'Attending'
    )
    .map((guest) => guest.id)
  // "Can Bring Kids" is one list per household, shown on any event a tagged
  // parent is attending. undefined = not bringing kids.
  const householdGuests = rsvpFormData.selectedHousehold?.guests ?? []
  const kidsParent = householdGuests.find(hasKidsTag)
  const showKids = invitedGuests.some(
    (guest) => hasKidsTag(guest) && rsvpResponsesByGuestId[guest.id]?.rsvp === 'Attending'
  )
  const hasListedKids = householdGuests.some(isKidTagAlong)
  const [kids, setKids] = useState<PlusOneName[] | undefined>(() =>
    rsvpFormData.newKids?.length ? rsvpFormData.newKids : undefined
  )
  const blankKid = (): PlusOneName => ({ firstName: '', lastName: kidsParent?.lastName ?? '' })
  const hasNamedAllPlusOnes =
    attendingPlusOneIds.every((guestId) => isComplete(plusOneNames[guestId])) &&
    attendingHostIds.every(
      (hostId) => newPlusOnes[hostId] === undefined || isComplete(newPlusOnes[hostId])
    ) &&
    (!showKids || (kids ?? []).every(isComplete))
  const hasAnsweredAllGuests = eventResponses.length === invitedGuests.length && hasNamedAllPlusOnes

  return (
    <div className='flex flex-col gap-5'>
      <h2 className='text-2xl tracking-widest'>{event.name}</h2>
      {!!event.date && (
        <div className='flex gap-2'>
          <AiOutlineCalendar size={20} />
          <span>
            {formatDateStandard(event.date)}
            {event.startTime && ` at ${event.startTime}`}
          </span>
        </div>
      )}
      <ul>
        {invitedGuests.map((guest) => {
          const plusOneName = plusOneNames[guest.id]
          const showNameFields =
            !!plusOneName && rsvpResponsesByGuestId[guest.id]?.rsvp === 'Attending'
          return (
            <li key={guest.id} className='mb-3'>
              <div className='flex items-center justify-between'>
                <span>
                  {isUnnamedPlusOne(guest)
                    ? t('yourGuest')
                    : `${guest.firstName} ${guest.lastName}`}
                </span>
                <RsvpSelection
                  eventId={event.id}
                  guestId={guest.id}
                  guestName={`${guest.firstName} ${guest.lastName}`}
                  response={rsvpResponsesByGuestId[guest.id]}
                  onSelect={(response) => {
                    setRsvpResponsesByGuestId((prev) => ({
                      ...prev,
                      [response.guestId]: response,
                    }))
                  }}
                />
              </div>
              {showNameFields && (
                <NameFields
                  prompt={t('plusOneNamePrompt')}
                  name={plusOneName}
                  onChange={(name) => setPlusOneNames((prev) => ({ ...prev, [guest.id]: name }))}
                />
              )}
              {attendingHostIds.includes(guest.id) && (
                <div className='mt-2 flex flex-col gap-2'>
                  <label className='flex items-center gap-2 text-sm'>
                    <input
                      type='checkbox'
                      className='h-4 w-4'
                      checked={newPlusOnes[guest.id] !== undefined}
                      onChange={(e) =>
                        setNewPlusOnes((prev) => {
                          const { [guest.id]: _removed, ...rest } = prev
                          return e.target.checked
                            ? { ...rest, [guest.id]: { firstName: '', lastName: '' } }
                            : rest
                        })
                      }
                    />
                    {t('bringingGuest')}
                  </label>
                  {newPlusOnes[guest.id] !== undefined && (
                    <NameFields
                      name={newPlusOnes[guest.id] as PlusOneName}
                      onChange={(name) => setNewPlusOnes((prev) => ({ ...prev, [guest.id]: name }))}
                    />
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {showKids && (
        <div className='flex flex-col gap-2'>
          <label className='flex items-center gap-2 text-sm'>
            <input
              type='checkbox'
              className='h-4 w-4'
              checked={kids !== undefined}
              onChange={(e) => setKids(e.target.checked ? [blankKid()] : undefined)}
            />
            {hasListedKids ? t('bringingMoreKids') : t('bringingKids')}
          </label>
          {kids?.map((kid, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: rows are fully controlled inputs with no other identity
            <div key={index} className='flex items-end gap-2'>
              <div className='flex-1'>
                <NameFields
                  name={kid}
                  firstNameLabel={t('kidFirstName')}
                  lastNameLabel={t('kidLastName')}
                  onChange={(name) =>
                    setKids((prev) => prev?.map((existing, i) => (i === index ? name : existing)))
                  }
                />
              </div>
              <button
                type='button'
                className='border border-stone-400 px-3 py-2 text-sm text-stone-500'
                onClick={() =>
                  setKids((prev) => {
                    const next = prev?.filter((_, i) => i !== index) ?? []
                    return next.length > 0 ? next : undefined
                  })
                }
              >
                {t('removeKid')}
              </button>
            </div>
          ))}
          {kids !== undefined && kids.length < MAX_KIDS_PER_RSVP && (
            <button
              type='button'
              className='self-start border-stone-500 border-b text-sm'
              onClick={() => setKids((prev) => [...(prev ?? []), blankKid()])}
            >
              + {t('addKid')}
            </button>
          )}
        </div>
      )}
      <button
        className={`mt-3 py-3 text-white text-xl tracking-wide ${!hasAnsweredAllGuests ? 'cursor-not-allowed bg-stone-400' : 'bg-stone-700'}`}
        disabled={!hasAnsweredAllGuests}
        type='button'
        onClick={() => {
          const namedPlusOnes = Object.fromEntries(
            attendingPlusOneIds.map((guestId) => {
              const name = plusOneNames[guestId] ?? { firstName: '', lastName: '' }
              return [guestId, { firstName: name.firstName.trim(), lastName: name.lastName.trim() }]
            })
          ) as Record<number, PlusOneName>
          const nextPlusOneNames = { ...rsvpFormData.plusOneNames, ...namedPlusOnes }
          // Hosts answered on this step take this step's choice; others keep theirs.
          const nextNewPlusOnes = { ...(rsvpFormData.newPlusOnes ?? {}) }
          for (const hostId of attendingHostIds) {
            const name = newPlusOnes[hostId]
            if (name) nextNewPlusOnes[hostId] = trimName(name)
            else delete nextNewPlusOnes[hostId]
          }
          // Show the typed name (not the placeholder) on the confirmation screen.
          const responses = eventResponses.map((response) => {
            const name = nextPlusOneNames[response.guestId]
            return name
              ? { ...response, guestName: `${name.firstName} ${name.lastName}` }
              : response
          })
          updateRsvpForm({
            rsvpResponses: upsertRsvpResponses(rsvpFormData.rsvpResponses, responses),
            plusOneNames: nextPlusOneNames,
            newPlusOnes: nextNewPlusOnes,
            // A step with no tagged parent attending leaves the list alone.
            newKids: showKids ? (kids ?? []).map(trimName) : (rsvpFormData.newKids ?? []),
          })
          goNext?.()
        }}
      >
        {tCommon('continue')}
      </button>
      <button
        className={`mt-3 bg-gray-700 py-3 text-white text-xl tracking-wide`}
        type='submit'
        onClick={() => goBack?.()}
      >
        {tCommon('back')}
      </button>
    </div>
  )
}

type RsvpSelectionProps = {
  eventId: string
  guestId: number
  guestName: string
  response?: RsvpFormResponse
  onSelect: (response: RsvpFormResponse) => void
}

function RsvpSelection({ eventId, guestId, guestName, response, onSelect }: RsvpSelectionProps) {
  const t = useTranslations('rsvp')
  const selectedRsvp = response?.rsvp

  const handleOnSelect = (selection: 'Attending' | 'Declined') => {
    onSelect({
      eventId,
      guestId,
      guestName,
      rsvp: selection,
    })
  }

  return (
    <div className='flex gap-3'>
      <button
        type='button'
        className={`flex w-32 cursor-pointer items-center justify-center gap-1 border border-stone-400 py-2 ${selectedRsvp === 'Attending' ? 'bg-stone-700 text-white' : 'text-stone-400'}`}
        onClick={() => handleOnSelect('Attending')}
      >
        {selectedRsvp === 'Attending' && <IoIosCheckmarkCircleOutline size={20} />}
        {selectedRsvp === 'Attending' ? t('accepted') : t('accept')}
      </button>
      <button
        type='button'
        className={`flex w-32 cursor-pointer items-center justify-center gap-1 border border-stone-400 py-2 ${selectedRsvp === 'Declined' ? 'bg-stone-700 text-white' : 'text-stone-400'}`}
        onClick={() => handleOnSelect('Declined')}
      >
        {selectedRsvp === 'Declined' && <IoIosCheckmarkCircleOutline size={20} />}
        {selectedRsvp === 'Declined' ? t('declined') : t('decline')}
      </button>
    </div>
  )
}

function NameFields({
  prompt,
  name,
  firstNameLabel,
  lastNameLabel,
  onChange,
}: {
  prompt?: string
  name: PlusOneName
  firstNameLabel?: string
  lastNameLabel?: string
  onChange: (name: PlusOneName) => void
}) {
  const t = useTranslations('rsvp')
  const firstLabel = firstNameLabel ?? t('plusOneFirstName')
  const lastLabel = lastNameLabel ?? t('plusOneLastName')
  const inputClass =
    'w-1/2 border border-stone-400 bg-white p-2 text-black placeholder:text-gray-500'
  return (
    <div className='mt-2 flex flex-col gap-2'>
      {prompt && <span className='text-sm text-stone-500'>{prompt}</span>}
      <div className='flex gap-2'>
        <input
          type='text'
          autoComplete='off'
          aria-label={firstLabel}
          placeholder={firstLabel}
          value={name.firstName}
          onChange={(e) => onChange({ ...name, firstName: e.target.value })}
          className={inputClass}
        />
        <input
          type='text'
          autoComplete='off'
          aria-label={lastLabel}
          placeholder={lastLabel}
          value={name.lastName}
          onChange={(e) => onChange({ ...name, lastName: e.target.value })}
          className={inputClass}
        />
      </div>
    </div>
  )
}
