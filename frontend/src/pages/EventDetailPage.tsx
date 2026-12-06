import { useState, type ReactNode } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { CalendarDays, Check, Clock, MapPin, Minus, Plus, ShieldCheck, Share2, Ticket as TicketIcon } from "lucide-react"
import { BackLink, EmptyState, ErrorAlert, Spinner } from "@/components/common"
import { EventCover } from "@/components/EventCard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/auth"
import { api, apiCollection } from "@/lib/api"
import { formatDateRange, formatMoney, formatPrice, monthBadge, relativeDay } from "@/lib/format"
import type { EventItem, Ticket, TicketType } from "@/lib/types"
import { useApi } from "@/lib/use-api"
import { cn } from "@/lib/utils"

const MAX_PER_ORDER = 10

export default function EventDetailPage() {
  const { slug = "" } = useParams()
  const [copied, setCopied] = useState(false)
  const [now] = useState(() => Date.now())
  const { data, error, loading, reload } = useApi(
    (signal) => apiCollection<EventItem>(`/events?slug=${encodeURIComponent(slug)}`, signal).then((c) => c.items[0] ?? null),
    [slug],
  )

  if (loading && !data) return <Spinner />
  if (error) return <ErrorAlert error={error} />
  if (!data) {
    return (
      <EmptyState icon={<CalendarDays />} title="Event not found">
        <Link to="/" className="underline">Browse events</Link>
      </EmptyState>
    )
  }

  const event = data
  const { month, day } = monthBadge(event.startDate)

  const share = async () => {
    const url = window.location.href
    if (navigator.share) {
      await navigator.share({ title: event.title, url }).catch(() => {})
    } else {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div>
      <BackLink to="/">All events</BackLink>

      <EventCover id={event.id} className={cn("mb-10 min-h-72 rounded-[2rem] sm:min-h-96", event.past && "grayscale-[0.6]")}>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute right-5 top-5">
          <Button variant="secondary" size="sm" className="rounded-full bg-white/90 text-zinc-900 hover:bg-white" onClick={share}>
            {copied ? <Check /> : <Share2 />} {copied ? "Link copied" : "Share"}
          </Button>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-5 p-6 text-white sm:p-10">
          <div className="hidden shrink-0 rounded-2xl bg-white/95 px-4 py-2.5 text-center text-zinc-900 shadow-xl sm:block">
            <div className="text-primary text-xs font-bold tracking-widest">{month}</div>
            <div className="font-display text-4xl leading-none font-bold">{day}</div>
          </div>
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap gap-2">
              {event.past ? <Badge variant="glass">This event has ended</Badge> : <Badge variant="glass">{relativeDay(event.startDate, now)}</Badge>}
            </div>
            <h1 className="text-4xl leading-tight font-extrabold text-balance drop-shadow-sm sm:text-6xl">{event.title}</h1>
          </div>
        </div>
      </EventCover>

      <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
        <article>
          <dl className="grid gap-3 sm:grid-cols-3">
            <Info icon={<Clock />} label="When" value={formatDateRange(event.startDate, event.endDate)} />
            <Info icon={<MapPin />} label="Where" value={event.location} />
            <Info
              icon={<span className="text-xs font-bold">{event.organizerName.charAt(0).toUpperCase()}</span>}
              label="Hosted by"
              value={event.organizerName}
            />
          </dl>
          <h2 className="mt-10 mb-3 text-xl font-semibold">About this event</h2>
          <div className="text-foreground/85 text-[15px] leading-relaxed whitespace-pre-line">{event.description}</div>
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="bg-card rounded-3xl border p-2 shadow-xl shadow-black/[0.04]">
            <div className="flex items-center justify-between px-4 pt-4 pb-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <TicketIcon className="text-primary size-5" /> Tickets
              </h2>
              <span className="text-muted-foreground text-xs">Max {MAX_PER_ORDER} per order</span>
            </div>
            <div className="grid gap-2">
              {event.ticketTypes.length === 0 && (
                <p className="text-muted-foreground bg-muted/50 rounded-2xl p-6 text-center text-sm">No tickets on sale yet.</p>
              )}
              {event.ticketTypes.map((type) => (
                <TicketTypeRow key={type.id} type={type} disabled={event.past} onBooked={reload} />
              ))}
            </div>
            <p className="text-muted-foreground flex items-center justify-center gap-1.5 px-4 py-3 text-xs">
              <ShieldCheck className="size-3.5" /> Payment is simulated in this demo
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function Info({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="bg-card flex items-start gap-3 rounded-2xl border p-4">
      <div className="bg-primary/10 text-primary grid size-9 shrink-0 place-items-center rounded-xl [&>svg]:size-4">{icon}</div>
      <div className="min-w-0">
        <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{label}</dt>
        <dd className="mt-0.5 text-sm font-medium">{value}</dd>
      </div>
    </div>
  )
}

function TicketTypeRow({ type, disabled, onBooked }: { type: TicketType; disabled: boolean; onBooked: () => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const max = Math.min(MAX_PER_ORDER, type.remaining)
  const soldOut = type.remaining === 0
  const pct = type.quantity ? Math.round((type.sold / type.quantity) * 100) : 0

  const book = async () => {
    if (!user) {
      navigate("/login", { state: { from: window.location.pathname } })
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api<{ tickets: Ticket[] }>(`/ticket_types/${type.id}/book`, { method: "POST", body: { quantity } })
      navigate("/tickets", { state: { justBooked: quantity } })
    } catch (e) {
      setError(e)
      onBooked()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={cn("bg-muted/40 rounded-2xl p-4", (soldOut || disabled) && "opacity-70")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold">{type.name}</div>
          <div className={cn("text-xs", !soldOut && type.remaining <= 10 ? "font-medium text-amber-600 dark:text-amber-400" : "text-muted-foreground")}>
            {soldOut ? "Sold out" : type.remaining <= 10 ? `Only ${type.remaining} left` : `${type.remaining} available`}
          </div>
        </div>
        <div className="font-display text-xl font-bold">{formatPrice(type.priceCents)}</div>
      </div>
      <div className="bg-border mt-3 h-1 overflow-hidden rounded-full">
        <div className="from-primary to-brand-2 h-full rounded-full bg-gradient-to-r" style={{ width: `${pct}%` }} />
      </div>
      {!soldOut && !disabled && (
        <div className="mt-4 flex items-center gap-2">
          <div className="bg-card flex items-center rounded-xl border">
            <Button variant="ghost" size="icon-sm" aria-label="Fewer" disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)}>
              <Minus />
            </Button>
            <span className="w-7 text-center text-sm font-semibold tabular-nums">{quantity}</span>
            <Button variant="ghost" size="icon-sm" aria-label="More" disabled={quantity >= max} onClick={() => setQuantity((q) => q + 1)}>
              <Plus />
            </Button>
          </div>
          <Button variant="gradient" className="h-10 flex-1" onClick={book} disabled={busy}>
            {busy ? "Booking…" : type.priceCents ? `Book · ${formatMoney(type.priceCents * quantity)}` : "Reserve free"}
          </Button>
        </div>
      )}
      {error ? <div className="mt-3"><ErrorAlert error={error} title="Booking failed" /></div> : null}
    </div>
  )
}
