import { z } from 'zod'

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .nullish()
    .transform((value) => value || null)

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i
const HOST_WITH_PORT = /^[^/:]+\.[^/:]+:\d+(\/|$)/

/** Pasted links often lack the scheme ("canva.com/..."), so assume https. */
const withScheme = (value: string): string =>
  HAS_SCHEME.test(value) && !HOST_WITH_PORT.test(value) ? value : `https://${value}`

// Rendered as an href, so anything but http(s) (javascript:, data:) is rejected
const isWebUrl = (value: string): boolean => {
  if (/\s/.test(value) || !URL.canParse(value)) return false
  const { protocol, hostname } = new URL(value)
  return (protocol === 'https:' || protocol === 'http:') && hostname.includes('.')
}

const urlSchema = z
  .string()
  .trim()
  .max(2000, 'Link must be 2,000 characters or less')
  .nullish()
  .transform((value) => (value ? withScheme(value) : null))
  .refine((value) => value === null || isWebUrl(value), 'Enter a web link, like canva.com/design/…')

export const planningNoteFieldsSchema = z.object({
  title: optionalText(200, 'Title must be 200 characters or less'),
  url: urlSchema,
  body: optionalText(20_000, 'Notes must be 20,000 characters or less'),
})

const hasContent = (note: { title: string | null; url: string | null; body: string | null }) =>
  Boolean(note.title || note.url || note.body)

export const createPlanningNoteSchema = planningNoteFieldsSchema.refine(hasContent, {
  message: 'Add a link, a title or some notes',
  path: ['body'],
})

export const planningNoteIdSchema = z.object({ id: z.string().min(1) })

export const updatePlanningNoteSchema = z.object({
  id: z.string().min(1),
  data: createPlanningNoteSchema,
})
