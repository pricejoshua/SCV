/**
 * Planning Note Domain - service wiring
 */

import { PlanningNoteRepository } from '~/server/domains/planning-note/planning-note.repository'
import { PlanningNoteService } from '~/server/domains/planning-note/planning-note.service'
import { db } from '~/server/infrastructure/database'

export const planningNoteService = new PlanningNoteService(new PlanningNoteRepository(db))
