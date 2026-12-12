import { isUnnamedPlusOne, plusOnePlaceholderName } from '~/lib/guests/plus-one'

describe('plus-one placeholder', () => {
  it('builds a placeholder from the host name', () => {
    expect(plusOnePlaceholderName({ firstName: 'Jane', lastName: 'Smith' })).toEqual({
      firstName: 'Guest',
      lastName: 'of Jane Smith',
    })
  })

  it('recognizes only tag-alongs with the placeholder name', () => {
    const placeholder = plusOnePlaceholderName({ firstName: 'Jane', lastName: 'Smith' })
    expect(isUnnamedPlusOne({ ...placeholder, isTagAlong: true })).toBe(true)
    expect(isUnnamedPlusOne({ ...placeholder, isTagAlong: false })).toBe(false)
    expect(isUnnamedPlusOne({ firstName: 'Bob', lastName: 'Jones', isTagAlong: true })).toBe(false)
  })
})
