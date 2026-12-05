import type { NextRequest } from 'next/server'

const mockRewrite = jest.fn((_url: URL, _init?: unknown) => ({
  headers: new Headers(),
  cookies: { set: jest.fn() },
}))
const mockNext = jest.fn(() => ({ headers: new Headers(), cookies: { set: jest.fn() } }))

jest.mock('next/server', () => ({
  NextResponse: {
    redirect: jest.fn(),
    rewrite: (url: URL, init?: unknown) => mockRewrite(url, init),
    next: () => mockNext(),
  },
}))

const mockGetSessionCookie = jest.fn()
jest.mock('better-auth/cookies', () => ({
  getSessionCookie: () => mockGetSessionCookie(),
}))

import { householdInviteCookiePath, websiteCookiePath } from '~/lib/website/cookies'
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

  it('leaves / alone for signed-in users', async () => {
    process.env.ROOT_WEBSITE_SUBURL = 'josh-and-rebekah'
    mockGetSessionCookie.mockReturnValue('token')
    await proxy(request('/'))
    expect(mockRewrite).not.toHaveBeenCalled()
    expect(mockNext).toHaveBeenCalled()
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
})
