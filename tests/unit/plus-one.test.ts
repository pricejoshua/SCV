import {
  hasPlusOneTag,
  isPlusOneTagName,
  isUnnamedPlusOne,
  plusOneEligibleHostIds,
} from '~/lib/guests/plus-one'

const tagged = (id: number) => ({
  id,
  isTagAlong: false,
  guestTagAssignments: [{ guestTag: { name: 'Plus One' } }],
})
const plain = (id: number) => ({ id, isTagAlong: false, guestTagAssignments: [] })
const tagAlong = (id: number) => ({ id, isTagAlong: true, guestTagAssignments: [] })

describe('plus-one helpers', () => {
  it('matches the Plus One tag loosely', () => {
    expect(isPlusOneTagName('Plus One')).toBe(true)
    expect(isPlusOneTagName('plus-one')).toBe(true)
    expect(isPlusOneTagName('+1')).toBe(true)
    expect(isPlusOneTagName('Family')).toBe(false)
  })

  it('only counts tagged guests who are not tag-alongs', () => {
    expect(hasPlusOneTag(tagged(1))).toBe(true)
    expect(hasPlusOneTag(plain(1))).toBe(false)
    expect(hasPlusOneTag({ ...tagged(1), isTagAlong: true })).toBe(false)
  })

  it('gives each tagged guest one slot, minus tag-alongs already present', () => {
    expect(plusOneEligibleHostIds([plain(1), tagged(2)])).toEqual([2])
    expect(plusOneEligibleHostIds([tagged(2), tagAlong(3)])).toEqual([])
    expect(plusOneEligibleHostIds([tagged(5), tagged(2), tagAlong(9)])).toEqual([5])
  })

  it('recognizes placeholder-named tag-alongs', () => {
    expect(
      isUnnamedPlusOne({ firstName: 'Guest', lastName: 'of Jane Smith', isTagAlong: true })
    ).toBe(true)
    expect(isUnnamedPlusOne({ firstName: 'Sam', lastName: 'Lee', isTagAlong: true })).toBe(false)
  })
})
