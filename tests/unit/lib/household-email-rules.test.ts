import {
  bulkCreateHouseholdsSchema,
  createHouseholdSchema,
} from '~/server/domains/household/household.validator'
test('blank secondary email ok', () => {
  const r = createHouseholdSchema.safeParse({
    email: '',
    guestParty: [
      { firstName: 'A', email: 'a@b.com', isPrimaryContact: true, invites: {} },
      { firstName: 'B', email: '', invites: {} },
      { firstName: 'C', email: '  ', invites: {} },
    ],
  })
  expect(r.success).toBe(true)
  expect(r.data?.guestParty[1]?.email).toBeNull()
  expect(
    createHouseholdSchema.safeParse({
      guestParty: [{ firstName: 'A', email: 'nope', isPrimaryContact: true, invites: {} }],
    }).success
  ).toBe(false)
})

test('party needs at least one guest email', () => {
  const r = createHouseholdSchema.safeParse({
    guestParty: [
      { firstName: 'A', email: '', isPrimaryContact: true, invites: {} },
      { firstName: 'B', email: null, invites: {} },
    ],
  })
  expect(r.success).toBe(false)
  expect(r.error?.issues[0]?.message).toBe('At least one guest in the party needs an email')
})

test('CSV import does not require an email', () => {
  expect(
    bulkCreateHouseholdsSchema.safeParse({
      households: [{ guestParty: [{ firstName: 'A', isPrimaryContact: true, invites: {} }] }],
    }).success
  ).toBe(true)
})
