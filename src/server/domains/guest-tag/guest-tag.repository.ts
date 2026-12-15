import type { PrismaClient } from '@prisma/client'

import type {
  CreateGuestTagInput,
  GuestTag,
  GuestTagWithGuestCount,
  UpdateGuestTagInput,
} from '~/server/domains/guest-tag/guest-tag.types'

export class GuestTagRepository {
  constructor(private db: PrismaClient) {}

  /**
   * Create a new guest tag
   */
  async create(data: CreateGuestTagInput): Promise<GuestTag> {
    return this.db.guestTag.create({
      data,
    })
  }

  /**
   * Find guest tag by ID
   */
  async findById(id: string): Promise<GuestTagWithGuestCount | null> {
    return this.db.guestTag.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            guestTagAssignments: true,
          },
        },
      },
    })
  }

  /**
   * Find all guest tags for a wedding
   */
  async findByWeddingId(weddingId: string): Promise<GuestTag[]> {
    return this.db.guestTag.findMany({
      where: { weddingId },
      orderBy: { name: 'asc' },
    })
  }

  /**
   * Update a guest tag
   */
  async update(id: string, data: UpdateGuestTagInput): Promise<GuestTag> {
    return this.db.guestTag.update({
      where: { id },
      data,
    })
  }

  /**
   * Delete a guest tag
   */
  async delete(id: string): Promise<GuestTag> {
    return this.db.guestTag.delete({
      where: { id },
    })
  }

  /**
   * Check if a guest tag with the same name already exists for a wedding
   */
  async existsByName(weddingId: string, name: string): Promise<boolean> {
    const tag = await this.db.guestTag.findUnique({
      where: {
        weddingId_name: {
          weddingId,
          name,
        },
      },
    })

    return tag !== null
  }

  async belongsToWedding(id: string, weddingId: string): Promise<boolean> {
    const tag = await this.db.guestTag.findFirst({
      where: { id, weddingId },
      select: { id: true },
    })

    return tag !== null
  }

  async countGuestsInWedding(guestIds: number[], weddingId: string): Promise<number> {
    return this.db.guest.count({ where: { id: { in: guestIds }, weddingId } })
  }

  /**
   * Tag every guest; guests who already have the tag are skipped
   * @returns number of new assignments
   */
  async addToGuests(guestTagId: string, guestIds: number[]): Promise<number> {
    const result = await this.db.guestTagAssignment.createMany({
      data: guestIds.map((guestId) => ({ guestId, guestTagId })),
      skipDuplicates: true,
    })
    return result.count
  }

  /**
   * @returns number of removed assignments
   */
  async removeFromGuests(guestTagId: string, guestIds: number[]): Promise<number> {
    const result = await this.db.guestTagAssignment.deleteMany({
      where: { guestTagId, guestId: { in: guestIds } },
    })
    return result.count
  }
}
