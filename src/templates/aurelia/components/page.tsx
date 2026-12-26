import Link from 'next/link'
import { AureliaEvents } from '~/templates/aurelia/components/events'
import { AureliaNavbar } from '~/templates/aurelia/components/navbar'
import { AureliaSections } from '~/templates/aurelia/components/sections'
import { pageSections, sitePages } from '~/templates/shared/site-pages'
import type { TemplatePageProps } from '~/templates/types'

export function AureliaPage({ weddingData, path, page }: Readonly<TemplatePageProps>) {
  return (
    <main className='flex flex-col items-center gap-24 px-6 pb-28'>
      <header className='flex w-full max-w-4xl flex-col items-center gap-6 pt-12 text-center'>
        <Link
          href={path || '/'}
          className='font-[family-name:var(--tpl-heading-font)] text-4xl text-foreground italic'
        >
          {weddingData.brideFirstName}
          <span className='mx-2 font-light text-primary not-italic'>&</span>
          {weddingData.groomFirstName}
        </Link>
        <AureliaNavbar weddingData={weddingData} path={path} current={page} />
        <h1 className='sr-only'>{sitePages[page].title}</h1>
      </header>
      {page === 'details' ? <AureliaEvents events={weddingData.events} /> : null}
      <AureliaSections sections={pageSections(weddingData.sections, page)} />
    </main>
  )
}
