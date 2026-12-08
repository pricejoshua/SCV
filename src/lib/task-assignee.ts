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

/** A task can have several assignees, written as a comma-separated list ("Rebekah, Mom"). */
export function splitAssignees(assignee: string | null | undefined): string[] {
  return (assignee ?? '')
    .split(/[,;]/)
    .map((name) => name.trim().replace(/\s+/g, ' '))
    .filter((name) => name.length > 0)
}

/** True when any one of the task's assignees is this user. */
export function isAssignedToUser(
  assignee: string | null | undefined,
  userId: string | null | undefined,
  members: ReadonlyArray<AssignableMember>
): boolean {
  if (!userId) return false
  return splitAssignees(assignee).some((name) => resolveAssigneeUserId(name, members) === userId)
}

/**
 * Datalist options for a comma-separated input: each suggestion is the names already typed plus
 * one more, so picking it appends a name instead of replacing the list.
 */
export function getAssigneeCompletions(
  currentValue: string | null | undefined,
  suggestions: ReadonlyArray<string>
): string[] {
  const value = currentValue ?? ''
  const lastComma = Math.max(value.lastIndexOf(','), value.lastIndexOf(';'))
  if (lastComma === -1) return [...suggestions]

  const chosen = splitAssignees(value.slice(0, lastComma))
  const chosenKeys = new Set(chosen.map((name) => name.toLowerCase()))
  const prefix = chosen.join(', ')
  return suggestions
    .filter((name) => !chosenKeys.has(name.toLowerCase()))
    .map((name) => (prefix ? `${prefix}, ${name}` : name))
}

/** Display label for a member in assignee pickers. */
export function getMemberLabel(member: AssignableMember): string | null {
  return member.name?.trim() || member.email?.trim() || null
}
