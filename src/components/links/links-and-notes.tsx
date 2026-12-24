'use client'

import { ExternalLink, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { PlanningNoteDialog, type PlanningNoteKind } from '~/components/links/planning-note-dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '~/components/ui/alert-dialog'
import { Button } from '~/components/ui/button'
import type {
  PlanningNote,
  PlanningNoteInput,
} from '~/server/domains/planning-note/planning-note.types'
import { api } from '~/trpc/react'

type LinksAndNotesProps = { initialNotes: PlanningNote[] }

type DialogState = { kind: PlanningNoteKind; note?: PlanningNote }

const hostOf = (url: string): string => new URL(url).hostname.replace(/^www\./, '')

const labelOf = (note: PlanningNote): string =>
  note.title ?? (note.url ? hostOf(note.url) : 'Untitled note')

export function LinksAndNotes({ initialNotes }: Readonly<LinksAndNotesProps>) {
  const utils = api.useUtils()
  const { data: notes = [] } = api.planningNote.list.useQuery(undefined, {
    initialData: initialNotes,
  })
  // Kept after closing so the dialog's contents don't change while it animates out
  const [dialog, setDialog] = useState<DialogState>({ kind: 'link' })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const mutationOptions = {
    onSuccess: async () => {
      setDialogOpen(false)
      await utils.planningNote.list.invalidate()
    },
    onError: (error: { message: string }) => {
      toast.error(error.message)
    },
  }
  const createNote = api.planningNote.create.useMutation(mutationOptions)
  const updateNote = api.planningNote.update.useMutation(mutationOptions)
  const deleteNote = api.planningNote.delete.useMutation(mutationOptions)

  const openDialog = (state: DialogState) => {
    setDialog(state)
    setDialogOpen(true)
  }

  const save = (values: PlanningNoteInput) => {
    if (dialog.note) updateNote.mutate({ id: dialog.note.id, data: values })
    else createNote.mutate(values)
  }

  const links = notes.filter((note) => note.url !== null)
  const freeform = notes.filter((note) => note.url === null)

  return (
    <div className='mx-auto w-full max-w-5xl space-y-10'>
      <section aria-labelledby='links-heading' className='space-y-4'>
        <div className='flex items-center justify-between gap-4'>
          <h2 id='links-heading' className='font-display text-2xl'>
            Links
          </h2>
          <Button type='button' size='sm' onClick={() => openDialog({ kind: 'link' })}>
            <Plus aria-hidden='true' className='mr-1 h-4 w-4' />
            Add link
          </Button>
        </div>
        {links.length === 0 ? (
          <p className='text-muted-foreground text-sm'>
            Keep your Canva designs, Drive folders and other links here.
          </p>
        ) : (
          <ul className='grid gap-3 md:grid-cols-2'>
            {links.map((note) => (
              <li
                key={note.id}
                className='flex items-start gap-2 rounded-xl border border-border bg-card p-4'
              >
                <div className='min-w-0 flex-1'>
                  <a
                    href={note.url ?? undefined}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='inline-flex max-w-full items-center gap-1.5 font-medium text-primary hover:underline'
                  >
                    <span className='truncate'>{labelOf(note)}</span>
                    <ExternalLink aria-hidden='true' className='h-3.5 w-3.5 flex-shrink-0' />
                  </a>
                  {note.title && note.url ? (
                    <p className='truncate text-muted-foreground text-xs'>{hostOf(note.url)}</p>
                  ) : null}
                  {note.body ? (
                    <p className='mt-2 whitespace-pre-wrap break-words text-sm'>{note.body}</p>
                  ) : null}
                </div>
                <EditButton
                  label={labelOf(note)}
                  onClick={() => openDialog({ kind: 'link', note })}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby='notes-heading' className='space-y-4'>
        <div className='flex items-center justify-between gap-4'>
          <h2 id='notes-heading' className='font-display text-2xl'>
            Notes
          </h2>
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => openDialog({ kind: 'note' })}
          >
            <Plus aria-hidden='true' className='mr-1 h-4 w-4' />
            Add note
          </Button>
        </div>
        {freeform.length === 0 ? (
          <p className='text-muted-foreground text-sm'>Jot down anything you want to remember.</p>
        ) : (
          <ul className='grid gap-3 md:grid-cols-2'>
            {freeform.map((note) => (
              <li
                key={note.id}
                className='flex items-start gap-2 rounded-xl border border-border bg-card p-4'
              >
                <div className='min-w-0 flex-1 space-y-1'>
                  {note.title ? <h3 className='break-words font-medium'>{note.title}</h3> : null}
                  {note.body ? (
                    <p className='whitespace-pre-wrap break-words text-sm'>{note.body}</p>
                  ) : null}
                </div>
                <EditButton
                  label={labelOf(note)}
                  onClick={() => openDialog({ kind: 'note', note })}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <PlanningNoteDialog
        key={dialog.kind}
        kind={dialog.kind}
        note={dialog.note}
        open={dialogOpen}
        isSubmitting={createNote.isPending || updateNote.isPending}
        onOpenChange={setDialogOpen}
        onSubmit={save}
        onDelete={dialog.note ? () => setConfirmingDelete(true) : undefined}
      />

      <AlertDialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this {dialog.kind}?</AlertDialogTitle>
            <AlertDialogDescription>
              {dialog.note ? `"${labelOf(dialog.note)}" will be gone for good.` : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (dialog.note) deleteNote.mutate({ id: dialog.note.id })
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function EditButton({ label, onClick }: Readonly<{ label: string; onClick: () => void }>) {
  return (
    <button
      type='button'
      aria-label={`Edit ${label}`}
      onClick={onClick}
      className='-mt-2 -mr-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
    >
      <Pencil aria-hidden='true' className='h-4 w-4' />
    </button>
  )
}
