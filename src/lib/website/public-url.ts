import { websiteBasePath } from '~/lib/website/root-website'

export const getPublicWebsiteBaseUrl = (): string =>
  process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

/** Shareable link to a wedding website: the bare domain for the root wedding. */
export const computePublicWebsiteUrl = (subUrl: string): string =>
  `${getPublicWebsiteBaseUrl().replace(/\/+$/, '')}${websiteBasePath(subUrl)}`
