'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { Button } from '~/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Textarea } from '~/components/ui/textarea'
import { zodFormResolver } from '~/lib/forms/zod-form-resolver'
import type {
  PlanningNote,
  PlanningNoteInput,
} from '~/server/domains/planning-note/planning-note.types'
import {
  createPlanningNoteSchema,
  planningNoteFieldsSchema,
} from '~/server/domains/planning-note/planning-note.validator'

export type PlanningNoteKind = 'link' | 'note'

type FormValues = { title: string; url: string; body: string }

type PlanningNoteDialogProps = {
  kind: PlanningNoteKind
  note?: PlanningNote
  open: boolean
  isSubmitting: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: PlanningNoteInput) => void
  onDelete?: () => void
}

const { url, title, body } = planningNoteFieldsSchema.shape

const issueMessage = (result: { success: boolean; error?: z.ZodError }): string | null =>
  result.error?.issues[0]?.message ?? null

// Field strings in, field strings out; the server schema does the normalizing on submit
const formSchemaFor = (kind: PlanningNoteKind) =>
  z.object({ title: z.string(), url: z.string(), body: z.string() }).superRefine((values, ctx) => {
    const report = (path: keyof FormValues, message: string | null) => {
      if (message) ctx.addIssue({ code: 'custom', path: [path], message })
    }
    report('title', issueMessage(title.safeParse(values.title)))
    report('body', issueMessage(body.safeParse(values.body)))
    if (kind === 'link') {
      report('url', values.url.trim() ? issueMessage(url.safeParse(values.url)) : 'Paste a link')
    } else if (!values.title.trim() && !values.body.trim()) {
      report('body', 'Write something first')
    }
  })

const COPY = {
  link: { noun: 'link', description: 'Canva designs, Drive folders, anything you keep reopening.' },
  note: { noun: 'note', description: 'Anything worth writing down.' },
} as const

const toFormValues = (note?: PlanningNote): FormValues => ({
  title: note?.title ?? '',
  url: note?.url ?? '',
  body: note?.body ?? '',
})

export function PlanningNoteDialog(props: Readonly<PlanningNoteDialogProps>) {
  const { kind, note, open, isSubmitting, onOpenChange, onSubmit, onDelete } = props
  const {
    formState: { errors },
    handleSubmit,
    register,
    reset,
  } = useForm<FormValues>({
    resolver: zodFormResolver(formSchemaFor(kind)),
    defaultValues: toFormValues(note),
  })

  useEffect(() => {
    if (open) reset(toFormValues(note))
  }, [open, note, reset])

  const { noun, description } = COPY[kind]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {note ? 'Edit' : 'Add'} {noun}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={handleSubmit((values) => onSubmit(createPlanningNoteSchema.parse(values)))}
          className='space-y-4'
        >
          {kind === 'link' ? (
            <div className='space-y-2'>
              <Label htmlFor='planning-note-url'>Link</Label>
              <Input
                id='planning-note-url'
                type='url'
                inputMode='url'
                autoComplete='off'
                placeholder='https://www.canva.com/design/…'
                {...register('url')}
              />
              {errors.url ? (
                <p role='alert' className='text-destructive text-sm'>
                  {errors.url.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className='space-y-2'>
            <Label htmlFor='planning-note-title'>Title (optional)</Label>
            <Input
              id='planning-note-title'
              autoComplete='off'
              placeholder={kind === 'link' ? 'e.g., Save-the-date design' : 'e.g., Potluck ideas'}
              {...register('title')}
            />
            {errors.title ? (
              <p role='alert' className='text-destructive text-sm'>
                {errors.title.message}
              </p>
            ) : null}
          </div>

          <div className='space-y-2'>
            <Label htmlFor='planning-note-body'>
              {kind === 'link' ? 'Notes (optional)' : 'Note'}
            </Label>
            <Textarea
              id='planning-note-body'
              rows={kind === 'link' ? 3 : 8}
              {...register('body')}
            />
            {errors.body ? (
              <p role='alert' className='text-destructive text-sm'>
                {errors.body.message}
              </p>
            ) : null}
          </div>

          <DialogFooter className='gap-2 sm:gap-0'>
            {onDelete ? (
              <Button type='button' variant='ghost' onClick={onDelete} className='sm:mr-auto'>
                Delete
              </Button>
            ) : null}
            <Button type='button' variant='ghost' onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type='submit' disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
