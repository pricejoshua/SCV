import type { Metadata } from 'next'

import DashboardTopbar from '~/components/dashboard/dashboard-topbar'
import { LinksAndNotes } from '~/components/links/links-and-notes'
import { getRequiredWedding } from '~/server/application/authenticated-route/authenticated-route-data'
import { api } from '~/trpc/server'

export const metadata: Metadata = {
  title: 'Links & Notes',
  description: 'Saved links and notes for your wedding planning.',
}

export default async function LinksPage() {
  await getRequiredWedding()
  const notes = await api.planningNote.list()

  return (
    <>
      <DashboardTopbar title='Links & Notes' showManagementActions={false} />
      <main className='min-h-0 flex-1 overflow-y-auto px-4 py-5 lg:px-6 lg:py-6'>
        <LinksAndNotes initialNotes={notes} />
      </main>
    </>
  )
}
