import type { WeddingPageData } from '~/server/domains/website/website.types'
import type {
  WebsiteSection,
  WebsiteSectionType,
} from '~/server/domains/website-section/website-section.types'
import { hasStoryContent } from '~/templates/shared/story-sides'

/**
 * Content pages for templates that split the site by section (Classic, Aurelia).
 * Voyage has its own page map in `voyage/site.ts`. Every content section type
 * must belong to exactly one page here, or it won't show anywhere.
 */
export const sitePages = {
  story: { title: 'Our Story', sectionTypes: ['OUR_STORY', 'TIMELINE', 'WEDDING_PARTY'] },
  details: { title: 'Details', sectionTypes: ['DESTINATION', 'EXPERIENCES'] },
  travel: { title: 'Travel', sectionTypes: ['TRAVEL'] },
  faq: { title: 'Q&A', sectionTypes: ['FAQ'] },
  registry: { title: 'Registry', sectionTypes: ['REGISTRY'] },
} as const satisfies Record<string, { title: string; sectionTypes: readonly WebsiteSectionType[] }>

export type SitePage = keyof typeof sitePages

export function isSitePage(page: string): page is SitePage {
  return Object.hasOwn(sitePages, page)
}

function hasContent(section: WebsiteSection): boolean {
  switch (section.type) {
    case 'OUR_STORY':
      return hasStoryContent(section.content)
    case 'TIMELINE':
      return section.content.milestones.length > 0
    case 'WEDDING_PARTY':
      return section.content.members.length > 0
    case 'DESTINATION':
      return Boolean(section.content.body.trim() || section.content.imageUrl)
    case 'EXPERIENCES':
    case 'FAQ':
      return section.content.items.length > 0
    case 'TRAVEL':
      return Boolean(
        section.content.body.trim() ||
          section.content.services?.length ||
          section.content.stays?.length
      )
    case 'REGISTRY':
      return Boolean(section.content.body.trim() || section.content.links.length)
    default:
      return false
  }
}

/** The enabled sections on a page that have something to show, in the couple's order. */
export function pageSections(sections: WebsiteSection[], page: SitePage): WebsiteSection[] {
  const types: readonly WebsiteSectionType[] = sitePages[page].sectionTypes
  return sections.filter((section) => types.includes(section.type) && hasContent(section))
}

/** Pages worth linking to. Empty ones stay out of the menu and 404. */
export function visibleSitePages({
  sections,
  events,
}: Pick<WeddingPageData, 'sections' | 'events'>): SitePage[] {
  return (Object.keys(sitePages) as SitePage[]).filter(
    (page) => pageSections(sections, page).length > 0 || (page === 'details' && events.length > 0)
  )
}

export type SiteNavLink = { title: string; subPath: string; isCurrent: boolean }

/** Menu links shared by the page-per-section templates. */
export function siteNavLinks(
  weddingData: Pick<WeddingPageData, 'sections' | 'events' | 'website'>,
  current: SitePage | 'home'
): SiteNavLink[] {
  return [
    { title: 'Home', subPath: '', isCurrent: current === 'home' },
    ...visibleSitePages(weddingData).map((page) => ({
      title: sitePages[page].title,
      subPath: `/${page}`,
      isCurrent: current === page,
    })),
    ...(weddingData.website.isRsvpEnabled
      ? [{ title: 'RSVP', subPath: '/rsvp', isCurrent: false }]
      : []),
  ]
}
