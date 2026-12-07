/**
 * Communication Log Domain - Repository
 *
 * Database operations for the HouseholdNote entity.
 * Only handles manual note entries - system events are derived by the service layer.
 */

import type { PrismaClient } from '@prisma/client'

import {
  type HouseholdNote,
  INVITATION_SENT_NOTE,
} from '~/server/domains/communication-log/communication-log.types'

export class CommunicationLogRepository {
  constructor(private db: PrismaClient) {}

  /**
   * Find all notes for a household, newest first
   */
  async findByHouseholdId(householdId: string): Promise<HouseholdNote[]> {
    const rows = await this.db.householdNote.findMany({
      where: { householdId },
      orderBy: { createdAt: 'desc' },
    })
    return rows as HouseholdNote[]
  }

  /**
   * Create a new note
   */
  async create(data: {
    householdId: string
    weddingId: string
    message: string
    actorType: HouseholdNote['actorType']
  }): Promise<HouseholdNote> {
    const row = await this.db.householdNote.create({
      data: {
        householdId: data.householdId,
        weddingId: data.weddingId,
        message: data.message,
        actorType: data.actorType,
      },
    })
    return row as HouseholdNote
  }

  /**
   * Delete a note by ID
   */
  async delete(id: string): Promise<HouseholdNote> {
    const row = await this.db.householdNote.delete({
      where: { id },
    })
    return row as HouseholdNote
  }

  /**
   * Check if a note belongs to a wedding (for authorization)
   */
  async belongsToWedding(id: string, weddingId: string): Promise<boolean> {
    const note = await this.db.householdNote.findFirst({
      where: { id, weddingId },
      select: { id: true },
    })
    return note !== null
  }

  /**
   * Household IDs (in this wedding) that have been marked "invitation sent"
   */
  async findInvitationSentHouseholdIds(
    weddingId: string,
    householdIds?: string[]
  ): Promise<string[]> {
    const rows = await this.db.householdNote.findMany({
      where: {
        weddingId,
        ...INVITATION_SENT_NOTE,
        ...(householdIds ? { householdId: { in: householdIds } } : {}),
      },
      select: { householdId: true },
      distinct: ['householdId'],
    })
    return rows.map((row) => row.householdId)
  }

  async createInvitationSentMarkers(weddingId: string, householdIds: string[]): Promise<number> {
    if (householdIds.length === 0) return 0
    const result = await this.db.householdNote.createMany({
      data: householdIds.map((householdId) => ({
        householdId,
        weddingId,
        ...INVITATION_SENT_NOTE,
      })),
    })
    return result.count
  }

  async deleteInvitationSentMarkers(weddingId: string, householdIds: string[]): Promise<number> {
    const result = await this.db.householdNote.deleteMany({
      where: { weddingId, householdId: { in: householdIds }, ...INVITATION_SENT_NOTE },
    })
    return result.count
  }
}
