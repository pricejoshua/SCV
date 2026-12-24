import type { PlanningNote } from '@prisma/client'

export type { PlanningNote }

export type PlanningNoteInput = {
  title: string | null
  url: string | null
  body: string | null
}
