import type { PrismaClient } from '@prisma/client'

import type {
  PlanningNote,
  PlanningNoteInput,
} from '~/server/domains/planning-note/planning-note.types'

export class PlanningNoteRepository {
  constructor(private db: PrismaClient) {}

  async findByWeddingId(weddingId: string): Promise<PlanningNote[]> {
    return this.db.planningNote.findMany({
      where: { weddingId },
      orderBy: { updatedAt: 'desc' },
    })
  }

  async create(weddingId: string, data: PlanningNoteInput): Promise<PlanningNote> {
    return this.db.planningNote.create({ data: { ...data, weddingId } })
  }

  /** Scoped to the wedding; returns false when there is no such note in it. */
  async update(id: string, weddingId: string, data: PlanningNoteInput): Promise<boolean> {
    const { count } = await this.db.planningNote.updateMany({ where: { id, weddingId }, data })
    return count > 0
  }

  /** Scoped to the wedding; returns false when there is no such note in it. */
  async delete(id: string, weddingId: string): Promise<boolean> {
    const { count } = await this.db.planningNote.deleteMany({ where: { id, weddingId } })
    return count > 0
  }
}
