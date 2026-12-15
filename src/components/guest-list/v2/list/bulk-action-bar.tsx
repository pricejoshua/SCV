'use client'

import { Mail, Plus, Tag, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import type { GuestRow } from '~/components/guest-list/v2/list/guest-filters'
import { Button } from '~/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import { Input } from '~/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '~/components/ui/popover'
import { MAX_TAGS_PER_GUEST, pickRandomTagColor } from '~/lib/constants'
import { api } from '~/trpc/react'

type TagOption = { id: string; name: string; color?: string | null }

type BulkActionBarProps = {
  selectedRows: GuestRow[]
  allTags: TagOption[]
  onBulkTag: (guestIds: number[], tagId: string, action: 'add' | 'remove') => Promise<boolean>
  onBulkMarkSent?: (householdIds: string[]) => void
  invitationSentHouseholdIds?: Set<string>
  onClear: () => void
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const tagIdsOf = (row: GuestRow) => (row.guest.guestTags ?? []).map((t) => t.tagId)

export function BulkActionBar({
  selectedRows,
  allTags,
  onBulkTag,
  onBulkMarkSent,
  invitationSentHouseholdIds,
  onClear,
}: Readonly<BulkActionBarProps>) {
  const utils = api.useUtils()
  const createTagMutation = api.guestTag.create.useMutation()
  const [addOpen, setAddOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const row of selectedRows) {
      for (const tagId of tagIdsOf(row)) counts.set(tagId, (counts.get(tagId) ?? 0) + 1)
    }
    return counts
  }, [selectedRows])

  const removableTags = allTags.filter((tag) => tagCounts.has(tag.id))
  const unsentHouseholdIds = useMemo(
    () =>
      Array.from(new Set(selectedRows.map((row) => row.household.id))).filter(
        (id) => !invitationSentHouseholdIds?.has(id)
      ),
    [selectedRows, invitationSentHouseholdIds]
  )

  const trimmed = query.trim()
  const matchingTags = allTags.filter((tag) =>
    tag.name.toLowerCase().includes(trimmed.toLowerCase())
  )
  const canCreate =
    trimmed.length > 0 &&
    trimmed.length <= 20 &&
    !allTags.some((tag) => tag.name.toLowerCase() === trimmed.toLowerCase())

  const addTag = async (tagId: string) => {
    // Guests already at the per-guest tag limit are skipped so their next edit still saves
    const eligible = selectedRows.filter((row) => {
      const ids = tagIdsOf(row)
      return !ids.includes(tagId) && ids.length < MAX_TAGS_PER_GUEST
    })
    const atLimit = selectedRows.filter((row) => {
      const ids = tagIdsOf(row)
      return !ids.includes(tagId) && ids.length >= MAX_TAGS_PER_GUEST
    }).length
    if (atLimit > 0) {
      toast.warning(
        `Skipped ${plural(atLimit, 'guest', 'guests')} already at ${MAX_TAGS_PER_GUEST} tags`
      )
    }
    if (eligible.length === 0) {
      if (atLimit === 0) toast.info('Everyone selected already has that tag')
      return
    }
    await onBulkTag(
      eligible.map((row) => row.guest.id),
      tagId,
      'add'
    )
  }

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  const handlePickTag = (tagId: string) =>
    run(async () => {
      setAddOpen(false)
      setQuery('')
      await addTag(tagId)
    })

  const handleCreateTag = () =>
    run(async () => {
      try {
        const created = await createTagMutation.mutateAsync({
          name: trimmed,
          color: pickRandomTagColor(),
        })
        await utils.guestTag.getAll.invalidate()
        setAddOpen(false)
        setQuery('')
        await addTag(created.id)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to create tag')
      }
    })

  const handleRemoveTag = (tagId: string) =>
    run(async () => {
      const guestIds = selectedRows
        .filter((row) => tagIdsOf(row).includes(tagId))
        .map((row) => row.guest.id)
      if (guestIds.length > 0) await onBulkTag(guestIds, tagId, 'remove')
    })

  return (
    <div className='sticky top-0 z-20 flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-background/95 px-3 py-2 shadow-sm backdrop-blur'>
      <span className='mr-1 font-medium text-sm'>
        {plural(selectedRows.length, 'guest', 'guests')} selected
      </span>

      <Popover open={addOpen} onOpenChange={setAddOpen}>
        <PopoverTrigger asChild>
          <Button
            type='button'
            size='sm'
            variant='outline'
            disabled={busy}
            className='normal-case tracking-normal'
          >
            <Plus className='mr-1.5 h-3.5 w-3.5' aria-hidden='true' />
            Add tag
          </Button>
        </PopoverTrigger>
        <PopoverContent align='start' className='w-64 p-2'>
          <Input
            autoFocus
            placeholder='Find or create a tag'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              const exact = allTags.find((t) => t.name.toLowerCase() === trimmed.toLowerCase())
              if (exact) void handlePickTag(exact.id)
              else if (canCreate) void handleCreateTag()
            }}
            className='mb-2 h-8 text-sm'
          />
          <div className='max-h-60 overflow-y-auto'>
            {matchingTags.map((tag) => {
              const count = tagCounts.get(tag.id) ?? 0
              return (
                <button
                  key={tag.id}
                  type='button'
                  onClick={() => void handlePickTag(tag.id)}
                  className='flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent'
                >
                  <span className='flex items-center gap-2'>
                    {tag.color ? (
                      <span
                        className='h-2 w-2 rounded-full'
                        style={{ backgroundColor: tag.color }}
                      />
                    ) : null}
                    {tag.name}
                  </span>
                  {count > 0 ? (
                    <span className='text-muted-foreground text-xs'>
                      {count === selectedRows.length ? 'all have it' : `${count} have it`}
                    </span>
                  ) : null}
                </button>
              )
            })}
            {canCreate ? (
              <button
                type='button'
                onClick={() => void handleCreateTag()}
                className='flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-primary text-sm hover:bg-accent'
              >
                <Plus className='h-3.5 w-3.5' aria-hidden='true' />
                Create “{trimmed}”
              </button>
            ) : null}
            {matchingTags.length === 0 && !canCreate ? (
              <p className='px-2 py-1.5 text-muted-foreground text-sm'>
                {trimmed.length > 20 ? 'Tag names max out at 20 characters' : 'No tags yet'}
              </p>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type='button'
            size='sm'
            variant='outline'
            disabled={busy || removableTags.length === 0}
            className='normal-case tracking-normal'
          >
            <Tag className='mr-1.5 h-3.5 w-3.5' aria-hidden='true' />
            Remove tag
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='start'>
          {removableTags.map((tag) => (
            <DropdownMenuItem key={tag.id} onSelect={() => void handleRemoveTag(tag.id)}>
              <span className='flex-1'>{tag.name}</span>
              <span className='ml-3 text-muted-foreground text-xs'>{tagCounts.get(tag.id)}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {onBulkMarkSent ? (
        <Button
          type='button'
          size='sm'
          variant='outline'
          disabled={busy || unsentHouseholdIds.length === 0}
          onClick={() => onBulkMarkSent(unsentHouseholdIds)}
          className='normal-case tracking-normal'
          title='Marks the households of the selected guests'
        >
          <Mail className='mr-1.5 h-3.5 w-3.5' aria-hidden='true' />
          Mark invitation sent
          {unsentHouseholdIds.length > 0
            ? ` (${plural(unsentHouseholdIds.length, 'party', 'parties')})`
            : ''}
        </Button>
      ) : null}

      <Button
        type='button'
        size='sm'
        variant='ghost'
        onClick={onClear}
        className='ml-auto normal-case tracking-normal'
      >
        <X className='mr-1 h-3.5 w-3.5' aria-hidden='true' />
        Clear selection
      </Button>
    </div>
  )
}
