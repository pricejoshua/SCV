/**
 * Slug of the wedding website also served at `/` to signed-out visitors, from
 * `ROOT_WEBSITE_SUBURL`. Undefined when unset or not a plain slug.
 */
export const getRootWebsiteSubUrl = (): string | undefined => {
  const value = process.env.ROOT_WEBSITE_SUBURL?.trim()
  return value && /^[A-Za-z0-9_-]+$/.test(value) ? value : undefined
}
