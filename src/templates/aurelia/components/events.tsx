import { formatDateStandard } from '~/app/utils/helpers'
import type { WeddingPageData } from '~/server/domains/website/website.types'

const headingFont = 'font-[family-name:var(--tpl-heading-font)]'

export function AureliaEvents({ events }: Readonly<{ events: WeddingPageData['events'] }>) {
  if (events.length === 0) return null
  return (
    <section className='grid w-full max-w-4xl gap-8 sm:grid-cols-2'>
      {events.map((event) => (
        <div
          key={event.id}
          className='flex flex-col items-center gap-3 rounded-[20px] border border-border bg-card px-8 py-10 text-center text-card-foreground'
        >
          <h2 className={`${headingFont} text-3xl text-primary italic`}>{event.name}</h2>
          {!!event.date && (
            <span className='text-muted-foreground text-sm uppercase tracking-[0.2em]'>
              {formatDateStandard(event.date)}
            </span>
          )}
          {!!event.startTime && (
            <span className='text-muted-foreground text-sm'>
              {event.startTime}
              {!!event.endTime && ` – ${event.endTime}`}
            </span>
          )}
          {!!event.venue && (
            <span className='text-foreground text-sm uppercase tracking-[0.18em]'>
              {event.venue}
            </span>
          )}
        </div>
      ))}
    </section>
  )
}
