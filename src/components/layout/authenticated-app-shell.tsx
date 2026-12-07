'use client'

import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { EttaChat } from '~/components/etta/EttaChat'
import SidebarNavFrame from '~/components/nav/sidebar-nav'

// Below Tailwind's lg breakpoint, Etta renders as a full-screen overlay
const MOBILE_ETTA_QUERY = '(max-width: 1023px)'

type AuthenticatedSidebarContextValue = {
  openSidebar: () => void
}

const AuthenticatedSidebarContext = createContext<AuthenticatedSidebarContextValue>({
  openSidebar: () => {},
})

export function useAuthenticatedSidebar(): AuthenticatedSidebarContextValue {
  return useContext(AuthenticatedSidebarContext)
}

type AuthenticatedAppShellProps = {
  children: ReactNode
  coupleName?: string
  currentUserFirstName?: string
  currentUserInitials?: string
  weddingDate?: string
  weddingLocation?: string
  showEttaPanel?: boolean
  weddingId?: string
  isEttaConfigured?: boolean
}

export default function AuthenticatedAppShell(props: Readonly<AuthenticatedAppShellProps>) {
  const {
    children,
    coupleName,
    currentUserFirstName,
    currentUserInitials,
    weddingDate,
    weddingLocation,
    showEttaPanel = false,
    weddingId,
    isEttaConfigured = false,
  } = props
  const [isOpen, setIsOpen] = useState(false)
  const [isEttaPanelOpen, setIsEttaPanelOpen] = useState(showEttaPanel)
  // The mobile overlay covers the whole page, so it only renders once the
  // initial open state has been decided on the client. Otherwise it would
  // flash over the page on every load before the effect below closes it.
  const [hasResolvedEttaState, setHasResolvedEttaState] = useState(false)

  useEffect(() => {
    document.body.classList.add('overflow-hidden')
    return () => document.body.classList.remove('overflow-hidden')
  }, [])

  useEffect(() => {
    setHasResolvedEttaState(true)

    if (!showEttaPanel) {
      setIsEttaPanelOpen(false)
      return
    }

    // On small screens Etta is a full-screen overlay, so it always starts
    // closed. The saved preference only applies to the desktop side panel and
    // is not overwritten here.
    if (window.matchMedia(MOBILE_ETTA_QUERY).matches) {
      setIsEttaPanelOpen(false)
      return
    }

    const saved = localStorage.getItem('etta-panel-open')
    setIsEttaPanelOpen(saved ? saved === 'true' : true)
  }, [showEttaPanel])

  const toggleEttaPanel = useCallback(() => {
    // Opening or closing the full-screen overlay on a small screen is a one-off
    // choice, so only the desktop side panel's state is remembered
    const isSmallScreen = window.matchMedia(MOBILE_ETTA_QUERY).matches
    setIsEttaPanelOpen((prev) => {
      const next = !prev
      if (!isSmallScreen) localStorage.setItem('etta-panel-open', String(next))
      return next
    })
  }, [])

  // Close mobile Etta overlay on Escape key
  useEffect(() => {
    if (!isEttaPanelOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && window.matchMedia(MOBILE_ETTA_QUERY).matches) {
        toggleEttaPanel()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isEttaPanelOpen, toggleEttaPanel])

  return (
    <AuthenticatedSidebarContext.Provider value={{ openSidebar: () => setIsOpen(true) }}>
      <div className='flex h-screen overflow-hidden bg-background'>
        <SidebarNavFrame
          isOpen={isOpen}
          setIsOpen={setIsOpen}
          coupleName={coupleName}
          ettaPanelOpen={isEttaPanelOpen}
          onToggleEttaPanel={showEttaPanel ? toggleEttaPanel : undefined}
          userFirstName={currentUserFirstName}
          userInitials={currentUserInitials}
          weddingDate={weddingDate}
          weddingLocation={weddingLocation}
        />
        <div className='flex min-h-0 flex-1 overflow-hidden'>
          <div className='flex min-h-0 flex-1 flex-col overflow-hidden'>{children}</div>
          {/* Desktop Etta panel — collapses between w-14 and w-80, like the left sidebar.
              The chat stays mounted while collapsed so the conversation survives. */}
          {showEttaPanel && weddingId && (
            <aside
              className={`hidden h-full flex-shrink-0 overflow-hidden border-sidebar-border border-l motion-safe:transition-[width] motion-safe:duration-200 lg:flex lg:flex-col ${
                isEttaPanelOpen ? 'w-80' : 'w-14'
              }`}
            >
              <div className={isEttaPanelOpen ? 'flex h-full w-80 flex-col' : 'hidden'}>
                <EttaChat
                  weddingId={weddingId}
                  persona='planner'
                  isConfigured={isEttaConfigured}
                  onCollapse={toggleEttaPanel}
                />
              </div>
              {!isEttaPanelOpen && (
                <div className='flex h-full flex-col items-center gap-2 bg-sidebar py-4'>
                  <button
                    type='button'
                    aria-label='Expand Etta panel'
                    aria-expanded={false}
                    title='Expand Etta panel'
                    onClick={toggleEttaPanel}
                    className='flex h-11 w-11 items-center justify-center rounded-md text-sidebar-foreground/70 transition-colors hover:bg-sidebar-foreground/[0.06] hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-1 focus-visible:ring-offset-sidebar'
                  >
                    <svg
                      aria-hidden='true'
                      className='h-4 w-4'
                      fill='none'
                      stroke='currentColor'
                      viewBox='0 0 24 24'
                      strokeWidth={1.5}
                    >
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        d='M15.75 19.5L8.25 12l7.5-7.5'
                      />
                    </svg>
                  </button>
                  <button
                    type='button'
                    aria-label='Open Etta'
                    title='Open Etta'
                    onClick={toggleEttaPanel}
                    className='flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold to-primary font-serif text-lg text-white italic shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-1 focus-visible:ring-offset-sidebar'
                  >
                    E
                  </button>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* Mobile Etta overlay — full-screen drawer from right */}
        {showEttaPanel && weddingId && isEttaPanelOpen && hasResolvedEttaState && (
          <div
            className='fixed inset-0 z-50 lg:hidden'
            role='dialog'
            aria-modal='true'
            aria-label='Etta AI assistant'
          >
            <div
              className='absolute inset-0 bg-black/60'
              onClick={toggleEttaPanel}
              aria-hidden='true'
            />
            <aside className='relative ml-auto flex h-full w-full max-w-sm flex-col overflow-hidden'>
              <EttaChat
                weddingId={weddingId}
                persona='planner'
                isConfigured={isEttaConfigured}
                onClose={toggleEttaPanel}
              />
            </aside>
          </div>
        )}
      </div>
    </AuthenticatedSidebarContext.Provider>
  )
}
