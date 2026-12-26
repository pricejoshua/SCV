import Link from 'next/link'
import { ClassicEvents } from '~/templates/classic/components/events'
import { ClassicNavbar } from '~/templates/classic/components/navbar'
import { ClassicSections } from '~/templates/classic/components/sections'
import { pageSections, sitePages } from '~/templates/shared/site-pages'
import type { TemplatePageProps } from '~/templates/types'

export function ClassicPage({ weddingData, path, page }: Readonly<TemplatePageProps>) {
  return (
    <main className='flex flex-col items-center gap-20 pb-24 text-center text-zinc-500 tracking-widest'>
      <header className='w-full pt-10'>
        <Link href={path || '/'} className='font-medium text-4xl tracking-widest'>
          {weddingData.brideFirstName} & {weddingData.groomFirstName}
        </Link>
        <ClassicNavbar weddingData={weddingData} path={path} current={page} />
        <h1 className='sr-only'>{sitePages[page].title}</h1>
      </header>
      {page === 'details' ? <ClassicEvents events={weddingData.events} /> : null}
      <ClassicSections sections={pageSections(weddingData.sections, page)} />
    </main>
  )
}
