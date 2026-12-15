import { hasKidsTag, isKidsTagName, isKidTagAlong, kidsHostId } from '~/lib/guests/kids'
import { plusOneEligibleHostIds } from '~/lib/guests/plus-one'

const tagged = (id: number, name = 'Can Bring Kids') => ({
  id,
  isTagAlong: false,
  guestTagAssignments: [{ guestTag: { name } }],
})
const kid = (id: number) => ({ id, isTagAlong: true, ageGroup: 'CHILD', guestTagAssignments: [] })

describe('kids helpers', () => {
  it('matches the Can Bring Kids tag loosely but not a plain "Kids" label', () => {
    expect(isKidsTagName('Can Bring Kids')).toBe(true)
    expect(isKidsTagName('can-bring-kids')).toBe(true)
    expect(isKidsTagName('+Kids')).toBe(true)
    expect(isKidsTagName('Kids welcome')).toBe(true)
    expect(isKidsTagName('Kids')).toBe(false)
    expect(isKidsTagName('Plus One')).toBe(false)
  })

  it('only grants to tagged guests who are not tag-alongs', () => {
    expect(hasKidsTag(tagged(1))).toBe(true)
    expect(hasKidsTag({ ...tagged(1), isTagAlong: true })).toBe(false)
  })

  it('picks one parent per household', () => {
    expect(kidsHostId([tagged(7), tagged(3), kid(9)])).toBe(3)
    expect(kidsHostId([kid(9)])).toBeUndefined()
  })

  it('kids do not use up a Plus One slot', () => {
    expect(isKidTagAlong(kid(2))).toBe(true)
    const plusOneHost = tagged(1, 'Plus One')
    expect(plusOneEligibleHostIds([plusOneHost, kid(2), kid(3)])).toEqual([1])
    expect(
      plusOneEligibleHostIds([plusOneHost, { id: 4, isTagAlong: true, guestTagAssignments: [] }])
    ).toEqual([])
  })
})
