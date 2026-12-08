import type { NextRequest } from 'next/server'

const mockRewrite = jest.fn((_url: URL, _init?: unknown) => ({
  headers: new Headers(),
  cookies: { set: jest.fn() },
}))
const mockNext = jest.fn(() => ({ headers: new Headers(), cookies: { set: jest.fn() } }))
const mockRedirect = jest.fn((_url: URL, _status?: number) => ({}))

jest.mock('next/server', () => ({
  NextResponse: {
    redirect: (url: URL, status?: number) => mockRedirect(url, status),
    rewrite: (url: URL, init?: unknown) => mockRewrite(url, init),
    next: () => mockNext(),
  },
}))

const mockGetSessionCookie = jest.fn()
jest.mock('better-auth/cookies', () => ({
  getSessionCookie: () => mockGetSessionCookie(),
}))

import { householdInviteCookiePath, websiteCookiePath } from '~/lib/website/cookies'
import { computePublicWebsiteUrl } from '~/lib/website/public-url'
import { websiteBasePath, websiteHomePath } from '~/lib/website/root-website'
import { proxy } from '~/proxy'

const request = (pathname: string, search = ''): NextRequest =>
  ({
    url: `https://example.com${pathname}${search}`,
    headers: new Headers(),
    nextUrl: { pathname, search },
    cookies: { get: jest.fn() },
  }) as unknown as NextRequest

describe('wedding website at the root domain', () => {
  beforeEach(() => {
    mockRewrite.mockClear()
    mockNext.mockClear()
    mockRedirect.mockClear()
    mockGetSessionCookie.mockReset()
  })
  afterEach(() => {
    delete process.env.ROOT_WEBSITE_SUBURL
  })

  it('rewrites / to the configured wedding page for signed-out visitors, keeping the query', async () => {
    process.env.ROOT_WEBSITE_SUBURL = 'josh-and-rebekah'
    await proxy(request('/', '?a=1'))
    expect(mockRewrite.mock.calls[0]?.[0].toString()).toBe(
      'https://example.com/w/josh-and-rebekah?a=1'
    )
  })

  it('shows the wedding at / to signed-in users too', async () => {
    process.env.ROOT_WEBSITE_SUBURL = 'josh-and-rebekah'
    mockGetSessionCookie.mockReturnValue('token')
    await proxy(request('/'))
    expect(mockRewrite.mock.calls[0]?.[0].toString()).toBe('https://example.com/w/josh-and-rebekah')
  })

  it('leaves / alone when unset or blank', async () => {
    await proxy(request('/'))
    process.env.ROOT_WEBSITE_SUBURL = '  '
    await proxy(request('/'))
    expect(mockRewrite).not.toHaveBeenCalled()
  })

  it('ignores a value that is not a plain slug', async () => {
    process.env.ROOT_WEBSITE_SUBURL = '../auth'
    await proxy(request('/'))
    expect(mockRewrite).not.toHaveBeenCalled()
  })

  it('does not rewrite other public pages', async () => {
    process.env.ROOT_WEBSITE_SUBURL = 'josh-and-rebekah'
    await proxy(request('/pricing'))
    expect(mockRewrite).not.toHaveBeenCalled()
  })

  it('scopes guest cookies to / only for the root wedding so / receives them', () => {
    process.env.ROOT_WEBSITE_SUBURL = 'josh-and-rebekah'
    expect(websiteCookiePath('josh-and-rebekah')).toBe('/')
    expect(householdInviteCookiePath('josh-and-rebekah')).toBe('/')
    expect(websiteCookiePath('someone-else')).toBe('/w/someone-else')
    delete process.env.ROOT_WEBSITE_SUBURL
    expect(householdInviteCookiePath('josh-and-rebekah')).toBe('/w/josh-and-rebekah')
  })

  it('serves the root wedding subpages at the root for everyone', async () => {
    process.env.ROOT_WEBSITE_SUBURL = 'josh-and-rebekah'
    await proxy(request('/rsvp', '?x=1'))
    mockGetSessionCookie.mockReturnValue('token')
    await proxy(request('/save-the-date/abc123'))
    await proxy(request('/story'))
    expect(mockRewrite.mock.calls.map(([url]) => url.toString())).toEqual([
      'https://example.com/w/josh-and-rebekah/rsvp?x=1',
      'https://example.com/w/josh-and-rebekah/save-the-date/abc123',
      'https://example.com/w/josh-and-rebekah/story',
    ])
  })

  it('does not claim subpage paths without a root wedding', async () => {
    await proxy(request('/rsvp'))
    expect(mockRewrite).not.toHaveBeenCalled()
  })

  it('redirects old /w/<root slug> links to the root domain', async () => {
    process.env.ROOT_WEBSITE_SUBURL = 'josh-and-rebekah'
    await proxy(request('/w/josh-and-rebekah/rsvp', '?x=1'))
    await proxy(request('/w/josh-and-rebekah'))
    expect(mockRedirect.mock.calls.map(([url]) => url.toString())).toEqual([
      'https://example.com/rsvp?x=1',
      'https://example.com/',
    ])
  })

  it('redirects /w/<root slug> for signed-in users and leaves other weddings alone', async () => {
    process.env.ROOT_WEBSITE_SUBURL = 'josh-and-rebekah'
    await proxy(request('/w/someone-else/rsvp'))
    expect(mockRedirect).not.toHaveBeenCalled()
    mockGetSessionCookie.mockReturnValue('token')
    await proxy(request('/w/josh-and-rebekah'))
    expect(mockRedirect.mock.calls[0]?.[0].toString()).toBe('https://example.com/')
  })

  it('builds root-domain links for the root wedding only', () => {
    process.env.ROOT_WEBSITE_SUBURL = 'josh-and-rebekah'
    const appUrl = process.env.NEXT_PUBLIC_APP_URL
    process.env.NEXT_PUBLIC_APP_URL = 'https://joshuaandrebekah.com/'
    expect(websiteBasePath('josh-and-rebekah')).toBe('')
    expect(websiteHomePath('josh-and-rebekah')).toBe('/')
    expect(websiteHomePath('someone-else')).toBe('/w/someone-else')
    expect(computePublicWebsiteUrl('josh-and-rebekah')).toBe('https://joshuaandrebekah.com')
    expect(computePublicWebsiteUrl('someone-else')).toBe(
      'https://joshuaandrebekah.com/w/someone-else'
    )
    if (appUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL
    else process.env.NEXT_PUBLIC_APP_URL = appUrl
  })
})
