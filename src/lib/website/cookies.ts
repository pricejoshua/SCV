import { getRootWebsiteSubUrl } from '~/lib/website/root-website'

/**
 * Cookie names for the public wedding-website flows.
 *
 * Both cookies are scoped per website (the slug is part of the name) so a guest
 * can hold credentials for several weddings at once without collisions.
 */

/**
 * Per-website household invite code, set when a guest opens their
 * save-the-date / invite link. Recognising this cookie lets us greet the guest
 * by name and skip the password prompt on a protected site.
 *
 * Scoped by {@link websiteCookiePath}.
 */
export const householdInviteCookieName = (websiteSubUrl: string): string =>
  `household_invite_${websiteSubUrl}`

/** Path the household invite cookie is scoped to. */
export const householdInviteCookiePath = (websiteSubUrl: string): string =>
  websiteCookiePath(websiteSubUrl)

/**
 * Path a website's guest cookies are scoped to: `/w/<slug>`, or `/` for the
 * wedding also served at the root domain so requests to `/` carry them. Cookie
 * names include the slug, so widening the path cannot mix up websites.
 */
export const websiteCookiePath = (websiteSubUrl: string): string =>
  websiteSubUrl === getRootWebsiteSubUrl() ? '/' : `/w/${websiteSubUrl}`

/** Per-website access token, set after a successful password unlock. */
export const websiteAccessCookieName = (websiteSubUrl: string): string =>
  `wws_access_${websiteSubUrl}`
