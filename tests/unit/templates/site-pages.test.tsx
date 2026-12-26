import { render, screen } from '@testing-library/react'

import type { WebsiteSection } from '~/server/domains/website-section/website-section.types'
import { WebsiteSectionType } from '~/server/domains/website-section/website-section.types'
import { AureliaHome } from '~/templates/aurelia/components/home'
import { AureliaPage } from '~/templates/aurelia/components/page'
import { ClassicHome } from '~/templates/classic/components/home'
import { ClassicHomeMobile } from '~/templates/classic/components/home-mobile'
import { ClassicPage } from '~/templates/classic/components/page'
import { sitePages, visibleSitePages } from '~/templates/shared/site-pages'

const section = (type: string, content: object) =>
  ({ id: type, type, content, isEnabled: true, position: 0 }) as unknown as WebsiteSection

const story = section('OUR_STORY', { heading: 'How we met', body: 'At school.' })
const registry = section('REGISTRY', { heading: 'Gifts', body: 'No gifts needed.', links: [] })
const emptyFaq = section('FAQ', { heading: 'Questions', items: [] })
const ceremony = {
  id: 'e1',
  name: 'Ceremony',
  date: new Date('2027-08-14T00:00:00Z'),
  startTime: '14:00',
  endTime: null,
  venue: 'The Church',
}
const wedding = {
  brideFirstName: 'Jane',
  groomFirstName: 'John',
  date: { standardFormat: 'August 14, 2027', numberFormat: '8/14/2027' },
  daysRemaining: 10,
  events: [ceremony],
  sections: [story, registry, emptyFaq],
  website: {
    headerImageUrl: null,
    coverPhotoUrl: null,
    isRsvpEnabled: true,
    coupleImageUrls: [],
    introText: '',
  },
} as never

describe('site pages', () => {
  it('gives every content section type exactly one page', () => {
    const standalone = ['HOME', 'SAVE_THE_DATE', 'INVITATION']
    const placed = Object.values(sitePages).flatMap((page) => [...page.sectionTypes])
    expect([...placed].sort()).toEqual(
      Object.values(WebsiteSectionType)
        .filter((type) => !standalone.includes(type))
        .sort()
    )
  })

  it('lists only pages with something on them', () => {
    expect(visibleSitePages(wedding)).toEqual(['story', 'details', 'registry'])
    expect(visibleSitePages({ sections: [emptyFaq], events: [] })).toEqual([])
  })
})

describe.each([
  ['Classic', ClassicHome],
  ['Classic mobile', ClassicHomeMobile],
  ['Aurelia', AureliaHome],
] as const)('%s home', (_name, Home) => {
  it('links to the pages instead of stacking their content', () => {
    render(<Home weddingData={wedding} path='' />)

    const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'))
    expect(links).toEqual(expect.arrayContaining(['/', '/story', '/details', '/registry', '/rsvp']))
    expect(links).not.toContain('/faq')
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByText('At school.')).toBeNull()
    expect(screen.queryByText('No gifts needed.')).toBeNull()
  })
})

describe.each([
  ['Classic', ClassicPage],
  ['Aurelia', AureliaPage],
] as const)('%s page', (_name, Page) => {
  it('shows only its own sections and marks itself in the menu', () => {
    render(<Page weddingData={wedding} path='/w/x' page='registry' />)

    expect(screen.getByText('No gifts needed.')).toBeInTheDocument()
    expect(screen.queryByText('At school.')).toBeNull()
    expect(screen.queryByRole('heading', { name: /^ceremony$/i })).toBeNull()
    const current = screen.getByRole('link', { name: 'Registry' })
    expect(current).toHaveAttribute('href', '/w/x/registry')
    expect(current).toHaveAttribute('aria-current', 'page')
  })

  it('puts events on the details page', () => {
    render(<Page weddingData={wedding} path='' page='details' />)
    expect(screen.getByRole('heading', { name: /^ceremony$/i })).toBeInTheDocument()
  })
})
