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
const parent = {
  id: 1,
  firstName: 'Jane',
  lastName: 'Smith',
  isTagAlong: false,
  guestTagAssignments: [{ guestTagId: 't', guestTag: { name: 'Can Bring Kids' } }],
  invitations: [{ eventId: 'event-1', rsvp: 'Invited' }],
}

describe('EventRsvpForm kids', () => {
  beforeEach(() => {
    mockUpdateRsvpForm.mockReset()
    mockRsvpFormData = {
      selectedHousehold: { id: 'h-1', guests: [parent] },
      rsvpResponses: [],
      answersToQuestions: [],
      plusOneNames: {},
      newPlusOnes: {},
      newKids: [],
    }
  })

  it('lets an attending tagged parent list any number of kids', () => {
    const goNext = jest.fn()
    render(
      <EventRsvpForm event={event as never} invitedGuests={[parent] as never} goNext={goNext} />
    )

    expect(screen.queryByText('bringingKids')).toBeNull()
    fireEvent.click(screen.getByText('accept'))
    fireEvent.click(screen.getByLabelText('bringingKids'))
    fireEvent.click(screen.getByText(/addKid/))

    const firstNames = screen.getAllByLabelText('kidFirstName')
    expect(firstNames).toHaveLength(2)
    expect(screen.getAllByLabelText('kidLastName')[0]).toHaveValue('Smith')

    const continueButton = screen.getByText('continue')
    expect(continueButton).toBeDisabled()
    fireEvent.change(firstNames[0] as HTMLElement, { target: { value: 'Ada ' } })
    fireEvent.change(firstNames[1] as HTMLElement, { target: { value: 'Bo' } })
    expect(continueButton).not.toBeDisabled()
    fireEvent.click(continueButton)

    expect(mockUpdateRsvpForm).toHaveBeenCalledWith(
      expect.objectContaining({
        newKids: [
          { firstName: 'Ada', lastName: 'Smith' },
          { firstName: 'Bo', lastName: 'Smith' },
        ],
      })
    )
  })

  it('does not offer kids without the tag', () => {
    const untagged = { ...parent, guestTagAssignments: [] }
    mockRsvpFormData.selectedHousehold = { id: 'h-1', guests: [untagged] }
    render(<EventRsvpForm event={event as never} invitedGuests={[untagged] as never} />)

    fireEvent.click(screen.getByText('accept'))
    expect(screen.queryByText('bringingKids')).toBeNull()
  })
})
