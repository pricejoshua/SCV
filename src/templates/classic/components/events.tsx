import { formatDateStandard } from '~/app/utils/helpers'
import type { WeddingPageData } from '~/server/domains/website/website.types'

export function ClassicEvents({ events }: Readonly<{ events: WeddingPageData['events'] }>) {
  return (
    <>
      {events.map((event) => (
        <div key={event.id} className='flex flex-col gap-2'>
          <h2 className='text-4xl tracking-widest'>{event.name.toLowerCase()}</h2>
          {!!event.date && (
            <span className='font-thin text-2xl'>{formatDateStandard(event.date)}</span>
          )}
          {!!event.startTime && (
            <span className='font-thin text-2xl'>
              {event.startTime}
              {!!event.endTime && ` - ${event.endTime}`}
            </span>
          )}
        </div>
      ))}
    </>
  )
}
