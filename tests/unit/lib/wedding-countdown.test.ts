import { calculateDaysRemaining, formatDaysToGo, getWeddingEvent } from '~/lib/wedding-countdown'

const wedding = new Date('2027-08-14T00:00:00.000Z') // @db.Date value

describe('calculateDaysRemaining', () => {
  it('counts calendar days in Eastern time, not UTC', () => {
    // 9 PM EDT Aug 13 is already Aug 14 in UTC; still 1 day to go locally
    expect(calculateDaysRemaining(wedding, new Date('2027-08-14T01:00:00Z'))).toBe(1)
    expect(calculateDaysRemaining(wedding, new Date('2027-08-14T04:00:00Z'))).toBe(0)
    // 11 PM EDT on the day is still the wedding day
    expect(calculateDaysRemaining(wedding, new Date('2027-08-15T03:00:00Z'))).toBe(0)
    expect(calculateDaysRemaining(wedding, new Date('2027-08-15T04:00:00Z'))).toBe(-1)
  })

  it('is stable across the day and DST changes', () => {
    expect(calculateDaysRemaining(wedding, new Date('2026-12-14T05:00:00Z'))).toBe(243)
    expect(calculateDaysRemaining(wedding, new Date('2026-12-15T04:59:00Z'))).toBe(243)
  })

  it('is undefined without a date', () => {
    expect(calculateDaysRemaining(null)).toBeUndefined()
  })
})

describe('getWeddingEvent', () => {
  const event = (name: string, date: string | null) => ({
    name,
    date: date ? new Date(date) : null,
  })

  it('prefers Wedding Day or Ceremony over earlier events', () => {
    const events = [event('Welcome Dinner', '2027-08-13'), event('Ceremony', '2027-08-14')]
    expect(getWeddingEvent(events)?.name).toBe('Ceremony')
  })

  it('falls back to the first dated event', () => {
    const events = [event('Brunch', null), event('Reception', '2027-08-14')]
    expect(getWeddingEvent(events)?.name).toBe('Reception')
  })
})

it('pluralizes', () => {
  expect(formatDaysToGo(1)).toBe('1 day to go')
  expect(formatDaysToGo(2)).toBe('2 days to go')
})
