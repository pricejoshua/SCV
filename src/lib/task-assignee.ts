/**
 * Task.assignee is free text ("Mom", "Best man"), but when it names someone with an account
 * we treat the task as theirs so "assigned to me" works. Matching is done at read time so
 * existing tasks and renamed accounts need no data migration.
 */

export type AssignableMember = {
  userId: string
  name: string | null
  email: string | null
}

const normalize = (value: string | null | undefined): string =>
  (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

const firstName = (value: string | null | undefined): string => normalize(value).split(' ')[0] ?? ''

/**
 * The account an assignee string refers to, or null for free-text names.
 * Matches full name or email exactly; a bare first name only when no other member shares it.
 */
export function resolveAssigneeUserId(
  assignee: string | null | undefined,
  members: ReadonlyArray<AssignableMember>
): string | null {
  const key = normalize(assignee)
  if (!key) return null

  const exact = members.find(
    (member) => normalize(member.name) === key || normalize(member.email) === key
  )
  if (exact) return exact.userId

  if (key.includes(' ')) return null
  const byFirstName = members.filter((member) => firstName(member.name) === key)
  return byFirstName.length === 1 ? (byFirstName[0]?.userId ?? null) : null
}

export function isAssignedToUser(
  assignee: string | null | undefined,
  userId: string | null | undefined,
  members: ReadonlyArray<AssignableMember>
): boolean {
  if (!userId) return false
  return resolveAssigneeUserId(assignee, members) === userId
}

/** Display label for a member in assignee pickers. */
export function getMemberLabel(member: AssignableMember): string | null {
  return member.name?.trim() || member.email?.trim() || null
}
