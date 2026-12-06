import { render, screen } from '@testing-library/react'

import { EventCard } from '~/app/(authenicated)/events/_components/event-card'
import { dateOnlyToLocal, localDateToDateOnly } from '~/lib/date-only'
import type { EventWithStats } from '~/server/domains/event/event.types'

const eventOn = (iso: string): EventWithStats =>
  ({
    id: 'evt-1',
    name: 'Ceremony',
    date: new Date(iso),
    startTime: null,
    endTime: null,
    venue: null,
    attire: null,
    description: null,
    weddingId: 'w',
    collectRsvp: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    guestResponses: { attending: 0, invited: 0, declined: 0, notInvited: 0 },
    estimatedAttendance: 0,
  }) as EventWithStats

describe('calendar dates (jest runs in America/Los_Angeles, see jest.config.ts)', () => {
  it('sanity: the test timezone is west of UTC', () => {
    expect(new Date('2027-08-15T00:00:00.000Z').getDate()).toBe(14)
  })

  it('dateOnlyToLocal keeps the stored day for an ISO instant and a plain date string', () => {
    for (const input of ['2027-08-15T00:00:00.000Z', '2027-08-15']) {
      const local = dateOnlyToLocal(input)
      expect([local.getFullYear(), local.getMonth(), local.getDate()]).toEqual([2027, 7, 15])
    }
  })

  it('localDateToDateOnly returns the day the picker showed', () => {
    expect(localDateToDateOnly(new Date(2027, 7, 15))).toBe('2027-08-15')
    expect(localDateToDateOnly(new Date(2027, 0, 5, 23, 30))).toBe('2027-01-05')
  })

  it('EventCard shows the stored day', () => {
    render(
      <EventCard
        event={eventOn('2027-08-15T00:00:00.000Z')}
        onEdit={jest.fn()}
        onDelete={jest.fn()}
        onManageGuests={jest.fn()}
        onManageQuestions={jest.fn()}
        onToggleCollectRsvp={jest.fn()}
      />
    )
    expect(screen.getByText('August 15th, 2027')).toBeInTheDocument()
  })
})
