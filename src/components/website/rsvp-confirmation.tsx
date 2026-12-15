'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { Dispatch, SetStateAction } from 'react'
import { FaCircleCheck } from 'react-icons/fa6'
import { RxCrossCircled } from 'react-icons/rx'
import type { Event, RsvpFormResponse } from '~/app/utils/shared-types'
import { type PlusOneName, useRsvpForm } from '~/components/contexts/rsvp-form-context'
import { kidsHostId } from '~/lib/guests/kids'

type RsvpConfirmationProps = {
  basePath: string
  setCurrentStep: Dispatch<SetStateAction<number>>
}

export default function RsvpConfirmation({ basePath, setCurrentStep }: RsvpConfirmationProps) {
  const t = useTranslations('rsvp')
  const rsvpFormData = useRsvpForm()
  // Kids are added to every event their parent is attending.
  const kidsParentId = kidsHostId(
    (rsvpFormData.selectedHousehold?.guests ?? []).filter((guest) =>
      rsvpFormData.rsvpResponses.some(
        (response) => response.guestId === guest.id && response.rsvp === 'Attending'
      )
    )
  )
  return (
    <div className='flex flex-col pt-5 pb-8'>
      <h2 className='text-2xl tracking-widest'>
        {t('confirmationTitle', {
          groomFirstName: rsvpFormData.weddingData.groomFirstName ?? '',
          brideFirstName: rsvpFormData.weddingData.brideFirstName ?? '',
        })}
      </h2>
      <Link
        className={`my-5 bg-gray-700 py-3 text-center text-white text-xl tracking-wide`}
        href={basePath}
      >
        {t('backToHomepage')}
      </Link>
      <div className='flex justify-between border-b-2 py-4'>
        <h2 className='text-xl'>{t('yourRsvpResponse')}</h2>
        <button type='button' className='border-b-2 py-1' onClick={() => setCurrentStep(3)}>
          {t('updateResponse')}
        </button>
      </div>
      <ul>
        {rsvpFormData.weddingData.events?.map((event: Event) => {
          const eventHasInvitedGuests = !!rsvpFormData.rsvpResponses.find(
            (response) => event.id === response.eventId
          )
          if (!eventHasInvitedGuests) return null
          return (
            <ConfirmationListItem
              key={event.id}
              event={event}
              rsvpResponses={rsvpFormData.rsvpResponses}
              newPlusOnes={rsvpFormData.newPlusOnes ?? {}}
              newKids={rsvpFormData.newKids ?? []}
              kidsParentId={kidsParentId}
            />
          )
        })}
      </ul>
    </div>
  )
}

const ConfirmationListItem = ({
  event,
  rsvpResponses,
  newPlusOnes,
  newKids,
  kidsParentId,
}: {
  event: Event
  rsvpResponses: RsvpFormResponse[]
  newPlusOnes: Record<number, PlusOneName>
  newKids: PlusOneName[]
  kidsParentId: number | undefined
}) => {
  const tCommon = useTranslations('common')
  const t = useTranslations('rsvp')
  const kidsComing =
    newKids.length > 0 &&
    kidsParentId !== undefined &&
    rsvpResponses.some(
      (response) =>
        response.eventId === event.id &&
        response.guestId === kidsParentId &&
        response.rsvp === 'Attending'
    )
  return (
    <li className='flex flex-col gap-3 border-b-2 py-6'>
      <div className='flex items-start justify-between'>
        <h3 className='font-bold text-lg'>{event.name}</h3>
        <button type='button' className='border-b-2 py-1'>
          {tCommon('addToCalendar')}
        </button>
      </div>
      {rsvpResponses.map((response) => {
        if (response.eventId === event.id) {
          return (
            <div key={`${event.id}_${response.guestId}`} className='flex items-center gap-3'>
              {response.rsvp === 'Attending' ? (
                <FaCircleCheck size={22} />
              ) : (
                <RxCrossCircled size={22} />
              )}
              {response.guestName}
              {response.rsvp === 'Attending' && newPlusOnes[response.guestId] && (
                <span>
                  + {newPlusOnes[response.guestId]?.firstName}{' '}
                  {newPlusOnes[response.guestId]?.lastName}
                </span>
              )}
            </div>
          )
        }
        return null
      })}
      {kidsComing && (
        <div className='flex items-center gap-3'>
          <FaCircleCheck size={22} />
          {t('kids')}: {newKids.map((kid) => `${kid.firstName} ${kid.lastName}`).join(', ')}
        </div>
      )}
    </li>
  )
}
