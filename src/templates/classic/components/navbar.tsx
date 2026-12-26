import Link from 'next/link'
import type { WeddingPageData } from '~/server/domains/website/website.types'
import { type SitePage, siteNavLinks } from '~/templates/shared/site-pages'

type ClassicNavbarProps = {
  weddingData: WeddingPageData
  path: string
  current: SitePage | 'home'
}

export function ClassicNavbar({ weddingData, path, current }: Readonly<ClassicNavbarProps>) {
  return (
    <nav aria-label='Wedding website' className='mt-10 mb-5 w-full px-6'>
      <ul className='flex w-full flex-wrap justify-center gap-x-6 gap-y-1 sm:gap-x-7'>
        {siteNavLinks(weddingData, current).map((link) => (
          <li key={link.subPath || 'home'}>
            <Link
              href={`${path}${link.subPath}` || '/'}
              aria-current={link.isCurrent ? 'page' : undefined}
              className='block border-transparent border-b-2 py-2 hover:border-gray-600 aria-[current=page]:border-gray-600'
            >
              {link.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
