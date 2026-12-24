import { createPlanningNoteSchema } from '~/server/domains/planning-note/planning-note.validator'

const urlFor = (url: string) => createPlanningNoteSchema.safeParse({ url }).data?.url

describe('createPlanningNoteSchema', () => {
  it.each([
    ['https://www.canva.com/design/abc/edit?x=1#p', 'https://www.canva.com/design/abc/edit?x=1#p'],
    ['  canva.com/design/abc ', 'https://canva.com/design/abc'],
    ['example.com:8080/a', 'https://example.com:8080/a'],
    ['http://example.com', 'http://example.com'],
  ])('accepts %s', (input, expected) => {
    expect(urlFor(input)).toBe(expected)
  })

  it.each([
    'javascript:alert(1)',
    'JavaScript://example.com/%0aalert(1)',
    'data:text/html,hi',
    'mailto:a@b.com',
    'just some words',
    'word',
  ])('rejects %s', (input) => {
    expect(createPlanningNoteSchema.safeParse({ url: input }).success).toBe(false)
  })

  it('turns blank fields into null and trims the rest', () => {
    expect(createPlanningNoteSchema.parse({ title: ' ', url: '', body: ' hi ' })).toEqual({
      title: null,
      url: null,
      body: 'hi',
    })
  })

  it('rejects an entirely blank note', () => {
    expect(createPlanningNoteSchema.safeParse({ title: ' ', url: '', body: '' }).success).toBe(
      false
    )
  })
})
