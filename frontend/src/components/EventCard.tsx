import { Link } from "react-router-dom"
import { MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { formatDateRange, formatPrice, monthBadge } from "@/lib/format"
import type { EventItem } from "@/lib/types"

export default function EventCard({ event }: { event: EventItem }) {
  const { month, day } = monthBadge(event.startDate)
  const remaining = event.ticketTypes.reduce((sum, t) => sum + t.remaining, 0)
  const minPrice = event.ticketTypes.length ? Math.min(...event.ticketTypes.map((t) => t.priceCents)) : null

  return (
    <Link
      to={`/events/${event.slug}`}
      className="group bg-card flex flex-col overflow-hidden rounded-xl border shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="from-primary/90 relative h-28 bg-gradient-to-br to-rose-500 p-4 text-white">
        <div className="absolute right-4 bottom-0 translate-y-1/2 rounded-lg border bg-white px-3 py-1.5 text-center text-zinc-900 shadow-sm">
          <div className="text-primary text-[10px] font-semibold tracking-wider">{month}</div>
          <div className="text-xl leading-none font-bold">{day}</div>
        </div>
        {event.past && <Badge variant="muted" className="bg-black/30 text-white">Ended</Badge>}
        {!event.past && remaining === 0 && <Badge className="bg-black/40">Sold out</Badge>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4 pt-6">
        <h3 className="group-hover:text-primary line-clamp-2 font-semibold transition-colors">{event.title}</h3>
        <p className="text-muted-foreground text-sm">{formatDateRange(event.startDate, event.endDate)}</p>
        <p className="text-muted-foreground flex items-center gap-1 text-sm">
          <MapPin className="size-3.5 shrink-0" /> <span className="truncate">{event.location}</span>
        </p>
        <div className="mt-auto pt-2 text-sm font-medium">
          {minPrice === null ? <span className="text-muted-foreground">Tickets coming soon</span> : <>From {formatPrice(minPrice)}</>}
        </div>
      </div>
    </Link>
  )
}
