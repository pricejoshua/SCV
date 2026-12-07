import { createHouseholdSchema } from '~/server/domains/household/household.validator'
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
