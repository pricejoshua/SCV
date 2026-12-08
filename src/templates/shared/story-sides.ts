import type {
  OurStorySectionContent,
  StorySide,
} from '~/server/domains/website-section/website-section.types'

/** The story sides worth rendering: those with a body. */
export function storySides(content: OurStorySectionContent): StorySide[] {
  return (content.sides ?? []).filter((side) => side.body.trim())
}

/** Whether the story section has anything to show. */
export function hasStoryContent(content: OurStorySectionContent): boolean {
  return Boolean(content.body.trim()) || storySides(content).length > 0
}
