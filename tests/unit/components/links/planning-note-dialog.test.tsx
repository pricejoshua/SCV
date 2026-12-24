import { fireEvent, render, screen, waitFor } from '@testing-library/react'

import { PlanningNoteDialog } from '~/components/links/planning-note-dialog'

const renderDialog = (overrides: Partial<Parameters<typeof PlanningNoteDialog>[0]> = {}) => {
  const onSubmit = jest.fn()
  render(
    <PlanningNoteDialog
      kind='link'
      open
      isSubmitting={false}
      onOpenChange={jest.fn()}
      onSubmit={onSubmit}
      {...overrides}
    />
  )
  return { onSubmit }
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save' }))

describe('PlanningNoteDialog', () => {
  it('saves a link pasted without https', async () => {
    const { onSubmit } = renderDialog()
    type('Link', 'canva.com/design/abc')
    save()

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title: null,
        url: 'https://canva.com/design/abc',
        body: null,
      })
    )
  })

  it('requires a valid link', async () => {
    const { onSubmit } = renderDialog()
    type('Title (optional)', 'Designs')
    save()
    expect(await screen.findByText('Paste a link')).toBeInTheDocument()

    type('Link', 'javascript:alert(1)')
    save()
    expect(await screen.findByText(/Enter a web link/)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('saves a note without asking for a link, but not an empty one', async () => {
    const { onSubmit } = renderDialog({ kind: 'note' })
    expect(screen.queryByLabelText('Link')).not.toBeInTheDocument()
    save()
    expect(await screen.findByText('Write something first')).toBeInTheDocument()

    type('Note', 'Ask about chairs')
    save()
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ title: null, url: null, body: 'Ask about chairs' })
    )
  })
})
