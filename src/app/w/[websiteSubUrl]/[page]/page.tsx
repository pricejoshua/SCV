import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { resolveInvitedHousehold } from '~/app/w/[websiteSubUrl]/_lib/invited-household'
import { loadVisitorWedding } from '~/app/w/[websiteSubUrl]/_lib/load-visitor-wedding'
import { grantWebsiteAccess } from '~/app/w/[websiteSubUrl]/_lib/website-access'
import PasswordPage from '~/components/website/password-page'
import { PersonalizedWelcome } from '~/components/website/personalized-welcome'
import { websiteBasePath } from '~/lib/website/root-website'
import type { WeddingPageData } from '~/server/domains/website/website.types'
import { resolveTemplate, TemplateThemeProvider } from '~/templates'
import { isSitePage, sitePages, visibleSitePages } from '~/templates/shared/site-pages'
import { VoyageContentPage } from '~/templates/voyage/components/content-page'
import { coupleIdentity, isVoyagePage, voyagePages } from '~/templates/voyage/site'

type ContentPage = { title: string; description?: string; content: (path: string) => ReactNode }

/** The page as this wedding's template renders it, or null when it doesn't exist there. */
function resolveContentPage(weddingData: WeddingPageData, page: string): ContentPage | null {
  if (!weddingData.websiteBuilderEnabled) return null
  const template = resolveTemplate(weddingData.website.templateId)
  if (template.id === 'voyage') {
    if (!isVoyagePage(page)) return null
    return {
      ...voyagePages[page],
      content: (path) => (
        <main>
          <VoyageContentPage weddingData={weddingData} path={path} page={page} />
        </main>
      ),
    }
  }
  if (!isSitePage(page) || !visibleSitePages(weddingData).includes(page)) return null
  const Page = template.components.Page
  if (!Page) return null
  return {
    title: sitePages[page].title,
    content: (path) => <Page weddingData={weddingData} path={path} page={page} />,
  }
}

type Props = { params: Promise<{ websiteSubUrl: string; page: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { websiteSubUrl, page } = await params
  if (!isVoyagePage(page) && !isSitePage(page)) return { title: 'Wedding Website' }
  const { loadResult } = await loadVisitorWedding(websiteSubUrl)
  // Never put wedding data into metadata before the guest has cleared the gate.
  if (loadResult.status !== 'ready') return { title: 'Wedding Website' }
  const contentPage = resolveContentPage(loadResult.weddingData, page)
  if (!contentPage) return { title: 'Wedding Website' }
  return {
    title: `${contentPage.title} — ${coupleIdentity(loadResult.weddingData).coupleNames}`,
    description: contentPage.description,
    icons: [{ rel: 'icon', url: `/w/${websiteSubUrl}/icon`, type: 'image/png', sizes: '32x32' }],
  }
}

export default async function ContentPageRoute({ params }: Props) {
  const { websiteSubUrl, page } = await params
  if (!isVoyagePage(page) && !isSitePage(page)) return notFound()
  const { loadResult, inviteToken } = await loadVisitorWedding(websiteSubUrl)
  if (loadResult.status === 'not-found') return notFound()
  if (loadResult.status === 'password-required') {
    async function verifyWebsitePassword(password: string) {
      'use server'
      return grantWebsiteAccess(websiteSubUrl, password)
    }
    return <PasswordPage verifyWebsitePassword={verifyWebsitePassword} />
  }
  const { weddingData } = loadResult
  const contentPage = resolveContentPage(weddingData, page)
  if (!contentPage) return notFound()
  const invitedHousehold = await resolveInvitedHousehold(websiteSubUrl, inviteToken)
  return (
    <TemplateThemeProvider template={resolveTemplate(weddingData.website.templateId)}>
      {invitedHousehold ? <PersonalizedWelcome invitedHousehold={invitedHousehold} /> : null}
      {contentPage.content(websiteBasePath(websiteSubUrl))}
    </TemplateThemeProvider>
  )
}
