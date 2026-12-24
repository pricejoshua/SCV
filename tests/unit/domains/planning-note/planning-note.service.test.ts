import { TRPCError } from '@trpc/server'

jest.mock('~/server/authz/permission-checker', () => ({ requirePermission: jest.fn() }))

import { requirePermission } from '~/server/authz/permission-checker'
import type { PlanningNoteRepository } from '~/server/domains/planning-note/planning-note.repository'
import { PlanningNoteService } from '~/server/domains/planning-note/planning-note.service'

const ctx = {
  userId: 'user-1',
  activeOrganization: { organizationId: 'org-1', role: 'member' },
}
const input = { title: 'Canva', url: 'https://canva.com', body: null }

const build = () => {
  const repo = {
    findByWeddingId: jest.fn().mockResolvedValue([]),
    create: jest.fn().mockResolvedValue({ id: 'note-1' }),
    update: jest.fn().mockResolvedValue(true),
    delete: jest.fn().mockResolvedValue(true),
  }
  return { repo, service: new PlanningNoteService(repo as unknown as PlanningNoteRepository) }
}

describe('PlanningNoteService', () => {
  it('scopes every operation to the active wedding', async () => {
    const { repo, service } = build()

    await service.list(ctx, 'wedding-1')
    await service.create(ctx, 'wedding-1', input)
    await service.update(ctx, 'wedding-1', 'note-1', input)
    await service.delete(ctx, 'wedding-1', 'note-1')

    expect(repo.findByWeddingId).toHaveBeenCalledWith('wedding-1')
    expect(repo.create).toHaveBeenCalledWith('wedding-1', input)
    expect(repo.update).toHaveBeenCalledWith('note-1', 'wedding-1', input)
    expect(repo.delete).toHaveBeenCalledWith('note-1', 'wedding-1')
  })

  it('reports a note that is not in the wedding as not found', async () => {
    const { repo, service } = build()
    repo.update.mockResolvedValue(false)
    repo.delete.mockResolvedValue(false)

    await expect(service.update(ctx, 'wedding-1', 'other', input)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
    await expect(service.delete(ctx, 'wedding-1', 'other')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
  })

  it('needs wedding read to list and wedding update to change anything', async () => {
    const { repo, service } = build()
    const requirePermissionMock = requirePermission as jest.Mock
    requirePermissionMock.mockImplementation(() => {
      throw new TRPCError({ code: 'FORBIDDEN' })
    })

    await expect(service.list(ctx, 'wedding-1')).rejects.toMatchObject({ code: 'FORBIDDEN' })
    expect(requirePermissionMock).toHaveBeenLastCalledWith(ctx, { wedding: ['read'] })

    for (const change of [
      () => service.create(ctx, 'wedding-1', input),
      () => service.update(ctx, 'wedding-1', 'note-1', input),
      () => service.delete(ctx, 'wedding-1', 'note-1'),
    ]) {
      await expect(change()).rejects.toMatchObject({ code: 'FORBIDDEN' })
      expect(requirePermissionMock).toHaveBeenLastCalledWith(ctx, { wedding: ['update'] })
    }
    expect(repo.create).not.toHaveBeenCalled()
    expect(repo.update).not.toHaveBeenCalled()
    expect(repo.delete).not.toHaveBeenCalled()
  })
})
