import { fireEvent, render, screen } from '@testing-library/react'

import EventRsvpForm from '~/components/website/forms/steps/event-rsvp'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('~/app/utils/helpers', () => ({ formatDateStandard: () => '' }))

const mockUpdateRsvpForm = jest.fn()
let mockRsvpFormData: Record<string, unknown>

jest.mock('~/components/contexts/rsvp-form-context', () => ({
  useRsvpForm: () => mockRsvpFormData,
  useUpdateRsvpForm: () => mockUpdateRsvpForm,
}))

const event = { id: 'event-1', name: 'Reception', date: null, questions: [] }
const host = {
  id: 1,
  firstName: 'Jane',
  lastName: 'Smith',
  isTagAlong: false,
  guestTagAssignments: [{ guestTagId: 't', guestTag: { name: 'Plus One' } }],
  invitations: [{ eventId: 'event-1', rsvp: 'Invited' }],
}

describe('EventRsvpForm plus-ones', () => {
  beforeEach(() => {
    mockUpdateRsvpForm.mockReset()
    mockRsvpFormData = {
      selectedHousehold: { id: 'h-1', guests: [host] },
      rsvpResponses: [],
      answersToQuestions: [],
      plusOneNames: {},
      newPlusOnes: {},
    }
  })

  it('lets a Plus One-tagged guest who accepts name a guest', () => {
    const goNext = jest.fn()
    render(<EventRsvpForm event={event as never} invitedGuests={[host] as never} goNext={goNext} />)

    expect(screen.queryByText('bringingGuest')).toBeNull()
    fireEvent.click(screen.getByText('accept'))
    fireEvent.click(screen.getByLabelText('bringingGuest'))

    const continueButton = screen.getByText('continue')
    expect(continueButton).toBeDisabled()

    fireEvent.change(screen.getByLabelText('plusOneFirstName'), { target: { value: ' Sam ' } })
    fireEvent.change(screen.getByLabelText('plusOneLastName'), { target: { value: 'Lee' } })
    expect(continueButton).not.toBeDisabled()
    fireEvent.click(continueButton)

    expect(mockUpdateRsvpForm).toHaveBeenCalledWith(
      expect.objectContaining({ newPlusOnes: { 1: { firstName: 'Sam', lastName: 'Lee' } } })
    )
    expect(goNext).toHaveBeenCalled()
  })

  it('does not offer a guest without the tag', () => {
    const untagged = { ...host, guestTagAssignments: [] }
    mockRsvpFormData.selectedHousehold = { id: 'h-1', guests: [untagged] }
    render(<EventRsvpForm event={event as never} invitedGuests={[untagged] as never} />)

    fireEvent.click(screen.getByText('accept'))
    expect(screen.queryByText('bringingGuest')).toBeNull()
  })
})
