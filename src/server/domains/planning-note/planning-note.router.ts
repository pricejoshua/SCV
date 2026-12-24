/**
 * Planning Note Domain - Router
 *
 * Saved links and freeform notes for the Links & Notes page.
 */

import { createTRPCRouter, protectedProcedure } from '~/server/api/trpc'
import { requireActiveWeddingId } from '~/server/authz/active-wedding'
import { planningNoteService } from '~/server/domains/planning-note'
import {
  createPlanningNoteSchema,
  planningNoteIdSchema,
  updatePlanningNoteSchema,
} from '~/server/domains/planning-note/planning-note.validator'

export const planningNoteRouter = createTRPCRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    const weddingId = requireActiveWeddingId(ctx.auth.activeWeddingId)
    return planningNoteService.list(ctx.authz, weddingId)
  }),

  create: protectedProcedure.input(createPlanningNoteSchema).mutation(async ({ ctx, input }) => {
    const weddingId = requireActiveWeddingId(ctx.auth.activeWeddingId)
    return planningNoteService.create(ctx.authz, weddingId, input)
  }),

  update: protectedProcedure.input(updatePlanningNoteSchema).mutation(async ({ ctx, input }) => {
    const weddingId = requireActiveWeddingId(ctx.auth.activeWeddingId)
    return planningNoteService.update(ctx.authz, weddingId, input.id, input.data)
  }),

  delete: protectedProcedure.input(planningNoteIdSchema).mutation(async ({ ctx, input }) => {
    const weddingId = requireActiveWeddingId(ctx.auth.activeWeddingId)
    return planningNoteService.delete(ctx.authz, weddingId, input.id)
  }),
})
