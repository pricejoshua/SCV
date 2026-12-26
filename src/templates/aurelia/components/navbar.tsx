import Link from 'next/link'
import type { WeddingPageData } from '~/server/domains/website/website.types'
import { type SitePage, siteNavLinks } from '~/templates/shared/site-pages'

type AureliaNavbarProps = {
  weddingData: WeddingPageData
  path: string
  current: SitePage | 'home'
}

export function AureliaNavbar({ weddingData, path, current }: Readonly<AureliaNavbarProps>) {
  return (
    <nav aria-label='Wedding website' className='w-full'>
      <ul className='flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-[0.72rem] uppercase tracking-[0.32em] sm:gap-x-9'>
        {siteNavLinks(weddingData, current).map((link) => (
          <li key={link.subPath || 'home'}>
            <Link
              href={`${path}${link.subPath}` || '/'}
              aria-current={link.isCurrent ? 'page' : undefined}
              className='block border-transparent border-b py-2 text-muted-foreground transition-colors hover:border-primary hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary'
            >
              {link.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
