/**
 * One source of truth for "which day is the wedding" and "how many days to go",
 * shared by the dashboard and the public website so they never disagree.
 */

/** Days flip at local midnight here, not at UTC midnight (8 PM EDT). */
export const WEDDING_TIME_ZONE = 'America/New_York'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const PRIMARY_EVENT_NAMES = ['wedding day', 'ceremony']

type DatedEvent = { name: string; date: Date | null }

/**
 * The wedding's main event: the one named "Wedding Day" or "Ceremony"
 * (onboarding creates "Ceremony"), else the first event with a date. Events are
 * expected in creation order.
 */
export function getWeddingEvent<T extends DatedEvent>(events: readonly T[]): T | undefined {
  return (
    events.find(
      (event) => event.date && PRIMARY_EVENT_NAMES.includes(event.name.trim().toLowerCase())
    ) ?? events.find((event) => event.date)
  )
}

export function getWeddingDate(events: readonly DatedEvent[]): Date | undefined {
  return getWeddingEvent(events)?.date ?? undefined
}

/** Today's calendar day in the wedding's time zone, as midnight UTC. */
function todayAsDateOnly(now: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  return Date.UTC(get('year'), get('month') - 1, get('day'))
}

/**
 * Whole calendar days from today (in the wedding's time zone) to the wedding
 * day, a `@db.Date` value at midnight UTC. 0 on the day, negative after.
 */
export function calculateDaysRemaining(
  weddingDate: Date | null | undefined,
  now: Date = new Date(),
  timeZone: string = WEDDING_TIME_ZONE
): number | undefined {
  if (!weddingDate) return undefined
  const wedding = new Date(weddingDate)
  const weddingDay = Date.UTC(wedding.getUTCFullYear(), wedding.getUTCMonth(), wedding.getUTCDate())
  return Math.round((weddingDay - todayAsDateOnly(now, timeZone)) / MS_PER_DAY)
}

/** "1 day to go" / "N days to go". */
export function formatDaysToGo(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'} to go`
}
