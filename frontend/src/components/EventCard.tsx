import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight, Clock, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { coverStyle } from "@/lib/cover"
import { formatPrice, formatTime, monthBadge } from "@/lib/format"
import type { EventItem } from "@/lib/types"
import { cn } from "@/lib/utils"

export function EventCover({ id, className, children }: { id: number; className?: string; children?: ReactNode }) {
  return (
    <div className={cn("relative overflow-hidden", className)} style={coverStyle(id)}>
      <div className="grain pointer-events-none absolute inset-0" />
      {children}
    </div>
  )
}

export default function EventCard({ event }: { event: EventItem }) {
  const { month, day } = monthBadge(event.startDate)
  const remaining = event.ticketTypes.reduce((sum, t) => sum + t.remaining, 0)
  const capacity = event.ticketTypes.reduce((sum, t) => sum + t.quantity, 0)
  const minPrice = event.ticketTypes.length ? Math.min(...event.ticketTypes.map((t) => t.priceCents)) : null
  const soldOut = !event.past && capacity > 0 && remaining === 0
  const almostGone = !event.past && !soldOut && capacity > 0 && remaining / capacity <= 0.15

  return (
    <Link
      to={`/events/${event.slug}`}
      className="group bg-card relative flex flex-col overflow-hidden rounded-3xl border p-2 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/[0.06]"
    >
      <EventCover id={event.id} className={cn("aspect-[16/10] rounded-2xl", event.past && "grayscale-[0.7]")}>
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
        <div className="absolute top-3 left-3 flex gap-1.5">
          {event.past && <Badge variant="glass">Ended</Badge>}
          {soldOut && <Badge variant="glass">Sold out</Badge>}
          {almostGone && <Badge variant="glass">🔥 Selling fast</Badge>}
          {minPrice === 0 && !event.past && <Badge variant="glass">Free</Badge>}
        </div>
        <div className="bg-card/95 absolute right-3 bottom-3 rounded-xl px-3 py-1.5 text-center shadow-lg backdrop-blur">
          <div className="text-primary text-[10px] leading-tight font-bold tracking-widest">{month}</div>
          <div className="font-display text-2xl leading-none font-bold">{day}</div>
        </div>
        <div className="absolute top-3 right-3 grid size-9 translate-y-1 place-items-center rounded-full bg-white/90 text-zinc-900 opacity-0 shadow transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="size-4" />
        </div>
      </EventCover>

      <div className="flex flex-1 flex-col gap-2 px-3 pt-4 pb-3">
        <h3 className="line-clamp-2 text-lg leading-snug font-semibold">{event.title}</h3>
        <div className="text-muted-foreground flex flex-col gap-1 text-sm">
          <span className="flex items-center gap-1.5">
            <Clock className="size-3.5 shrink-0" /> {formatTime(event.startDate)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0" /> <span className="truncate">{event.location}</span>
          </span>
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-dashed pt-3">
          <span className="text-sm">
            {minPrice === null ? (
              <span className="text-muted-foreground">Tickets soon</span>
            ) : (
              <>
                <span className="text-muted-foreground">from </span>
                <span className="font-semibold">{formatPrice(minPrice)}</span>
              </>
            )}
          </span>
          <span className="text-muted-foreground truncate pl-2 text-xs">by {event.organizerName}</span>
        </div>
      </div>
    </Link>
  )
}
