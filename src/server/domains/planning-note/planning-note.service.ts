import { TRPCError } from '@trpc/server'

import type { AuthzContext } from '~/server/authz/authorization.types'
import { requirePermission } from '~/server/authz/permission-checker'
import type { PlanningNoteRepository } from '~/server/domains/planning-note/planning-note.repository'
import type {
  PlanningNote,
  PlanningNoteInput,
} from '~/server/domains/planning-note/planning-note.types'

const notFound = () =>
  new TRPCError({ code: 'NOT_FOUND', message: 'This was already deleted. Refresh the page.' })

export class PlanningNoteService {
  constructor(private repo: PlanningNoteRepository) {}

  async list(ctx: AuthzContext, weddingId: string): Promise<PlanningNote[]> {
    requirePermission(ctx, { wedding: ['read'] })
    return this.repo.findByWeddingId(weddingId)
  }

  async create(
    ctx: AuthzContext,
    weddingId: string,
    input: PlanningNoteInput
  ): Promise<PlanningNote> {
    requirePermission(ctx, { wedding: ['update'] })
    return this.repo.create(weddingId, input)
  }

  async update(
    ctx: AuthzContext,
    weddingId: string,
    id: string,
    input: PlanningNoteInput
  ): Promise<void> {
    requirePermission(ctx, { wedding: ['update'] })
    if (!(await this.repo.update(id, weddingId, input))) throw notFound()
  }

  async delete(ctx: AuthzContext, weddingId: string, id: string): Promise<void> {
    requirePermission(ctx, { wedding: ['update'] })
    if (!(await this.repo.delete(id, weddingId))) throw notFound()
  }
}
