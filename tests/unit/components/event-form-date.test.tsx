import { render, screen } from '@testing-library/react'

import { ModernEventForm } from '~/components/forms/event/modern-event-form'

describe('ModernEventForm date (jest runs in America/Los_Angeles)', () => {
  it('opens on the stored day, not the day before', () => {
    render(
      <ModernEventForm
        mode='edit'
        open
        onOpenChange={jest.fn()}
        onSubmit={jest.fn()}
        event={
          {
            id: 'e1',
            name: 'Wedding Ceremony',
            date: new Date('2027-08-15T00:00:00.000Z'),
            startTime: null,
            endTime: null,
            venue: null,
            attire: null,
            description: null,
          } as never
        }
      />
    )
    expect(screen.getByText('August 15th, 2027')).toBeInTheDocument()
  })
})
