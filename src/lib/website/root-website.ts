/**
 * Slug of the wedding website also served at the root domain, from
 * `ROOT_WEBSITE_SUBURL` (inlined for the browser as
 * `NEXT_PUBLIC_ROOT_WEBSITE_SUBURL`). Undefined when unset or not a plain slug.
 */
export const getRootWebsiteSubUrl = (): string | undefined => {
  const value = (
    process.env.NEXT_PUBLIC_ROOT_WEBSITE_SUBURL || process.env.ROOT_WEBSITE_SUBURL
  )?.trim()
  return value && /^[A-Za-z0-9_-]+$/.test(value) ? value : undefined
}

/**
 * Path prefix for a website's public pages: `''` for the root wedding (its pages
 * live at `/rsvp`, `/story`, ...), otherwise `/w/<slug>`. Append `/rsvp` etc.;
 * use {@link websiteHomePath} for the home link itself.
 */
export const websiteBasePath = (subUrl: string): string =>
  subUrl === getRootWebsiteSubUrl() ? '' : `/w/${subUrl}`

/** Link target for a website's home page. */
export const websiteHomePath = (subUrl: string): string => websiteBasePath(subUrl) || '/'
