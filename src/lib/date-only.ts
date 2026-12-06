/**
 * Calendar dates (an event's day, the wedding day) are stored in `@db.Date`
 * columns and reach the browser as midnight UTC. Reading them with local-time
 * methods shows the previous day west of UTC, so read the UTC parts and build
 * a local date for pickers and formatters instead.
 */

/** Local-time Date for the calendar day of a stored date (Date, ISO instant or `yyyy-MM-dd`). */
export const dateOnlyToLocal = (value: Date | string): Date => {
  const date = new Date(value)
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

/** `yyyy-MM-dd` for the day a user picked in a local-time date picker. */
export const localDateToDateOnly = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
