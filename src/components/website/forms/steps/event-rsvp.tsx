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
import { isUnnamedPlusOne } from '~/lib/guests/plus-one'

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
  const hasNamedAllPlusOnes = attendingPlusOneIds.every((guestId) => {
    const name = plusOneNames[guestId]
    return !!name && name.firstName.trim().length > 0 && name.lastName.trim().length > 0
  })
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
                <div className='mt-2 flex flex-col gap-2'>
                  <span className='text-sm text-stone-500'>{t('plusOneNamePrompt')}</span>
                  <div className='flex gap-2'>
                    <input
                      type='text'
                      autoComplete='off'
                      aria-label={t('plusOneFirstName')}
                      placeholder={t('plusOneFirstName')}
                      value={plusOneName.firstName}
                      onChange={(e) =>
                        setPlusOneNames((prev) => ({
                          ...prev,
                          [guest.id]: { ...plusOneName, firstName: e.target.value },
                        }))
                      }
                      className='w-1/2 border border-stone-400 bg-white p-2 text-black placeholder:text-gray-500'
                    />
                    <input
                      type='text'
                      autoComplete='off'
                      aria-label={t('plusOneLastName')}
                      placeholder={t('plusOneLastName')}
                      value={plusOneName.lastName}
                      onChange={(e) =>
                        setPlusOneNames((prev) => ({
                          ...prev,
                          [guest.id]: { ...plusOneName, lastName: e.target.value },
                        }))
                      }
                      className='w-1/2 border border-stone-400 bg-white p-2 text-black placeholder:text-gray-500'
                    />
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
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
