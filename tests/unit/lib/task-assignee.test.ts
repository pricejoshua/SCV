import {
  getAssigneeCompletions,
  isAssignedToUser,
  resolveAssigneeUserId,
  splitAssignees,
} from '~/lib/task-assignee'

const members = [
  { userId: 'u-josh', name: 'Joshua Price', email: 'josh@example.com' },
  { userId: 'u-rebekah', name: 'Rebekah  Smith', email: 'rebekah@example.com' },
  { userId: 'u-sam1', name: 'Sam Lee', email: null },
  { userId: 'u-sam2', name: 'Sam Park', email: null },
]

describe('resolveAssigneeUserId', () => {
  it('matches full name, email, and a unique first name case-insensitively', () => {
    expect(resolveAssigneeUserId(' joshua price ', members)).toBe('u-josh')
    expect(resolveAssigneeUserId('Rebekah Smith', members)).toBe('u-rebekah')
    expect(resolveAssigneeUserId('REBEKAH@example.com', members)).toBe('u-rebekah')
    expect(resolveAssigneeUserId('Joshua', members)).toBe('u-josh')
  })

  it('leaves free-text and ambiguous names unlinked', () => {
    expect(resolveAssigneeUserId('Mom', members)).toBeNull()
    expect(resolveAssigneeUserId('Sam', members)).toBeNull()
    expect(resolveAssigneeUserId('Joshua Smith', members)).toBeNull()
    expect(resolveAssigneeUserId('', members)).toBeNull()
    expect(resolveAssigneeUserId(null, members)).toBeNull()
  })
})

describe('isAssignedToUser', () => {
  it('requires a signed-in user', () => {
    expect(isAssignedToUser('Joshua', 'u-josh', members)).toBe(true)
    expect(isAssignedToUser('Joshua', 'u-rebekah', members)).toBe(false)
    expect(isAssignedToUser('Joshua', null, members)).toBe(false)
  })
})

describe('multiple assignees', () => {
  it('splits on commas and semicolons, dropping blanks', () => {
    expect(splitAssignees(' Rebekah,  Mom ;, Best   man ')).toEqual(['Rebekah', 'Mom', 'Best man'])
    expect(splitAssignees(null)).toEqual([])
  })

  it('counts a task as mine if any assignee is me', () => {
    expect(isAssignedToUser('Mom, Joshua', 'u-josh', members)).toBe(true)
    expect(isAssignedToUser('Mom, Rebekah', 'u-josh', members)).toBe(false)
  })

  it('completes the last name in a comma list', () => {
    const names = ['Joshua Price', 'Mom', 'Rebekah Smith']
    expect(getAssigneeCompletions('', names)).toEqual(names)
    expect(getAssigneeCompletions('mom, Reb', names)).toEqual([
      'mom, Joshua Price',
      'mom, Rebekah Smith',
    ])
  })
})
