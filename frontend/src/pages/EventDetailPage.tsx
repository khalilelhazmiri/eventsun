import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { CalendarDays, MapPin, Minus, Plus, UserRound } from "lucide-react"
import { EmptyState, ErrorAlert, Spinner } from "@/components/common"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/context/auth"
import { api, apiCollection } from "@/lib/api"
import { formatDateRange, formatMoney, formatPrice } from "@/lib/format"
import type { EventItem, Ticket, TicketType } from "@/lib/types"
import { useApi } from "@/lib/use-api"

const MAX_PER_ORDER = 10

export default function EventDetailPage() {
  const { slug = "" } = useParams()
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
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <article>
        <div className="from-primary/90 mb-6 h-48 rounded-2xl bg-gradient-to-br to-rose-500" />
        {event.past && <Badge variant="muted" className="mb-3">This event has ended</Badge>}
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{event.title}</h1>
        <dl className="text-muted-foreground mt-4 grid gap-2 text-sm">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-4" /> {formatDateRange(event.startDate, event.endDate)}
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="size-4" /> {event.location}
          </div>
          <div className="flex items-center gap-2">
            <UserRound className="size-4" /> Hosted by {event.organizerName}
          </div>
        </dl>
        <div className="mt-6 leading-relaxed whitespace-pre-line">{event.description}</div>
      </article>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle>Tickets</CardTitle>
            <CardDescription>Up to {MAX_PER_ORDER} per order. Payment is simulated in this demo.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {event.ticketTypes.length === 0 && <p className="text-muted-foreground text-sm">No tickets on sale yet.</p>}
            {event.ticketTypes.map((type) => (
              <TicketTypeRow key={type.id} type={type} disabled={event.past} onBooked={reload} />
            ))}
          </CardContent>
        </Card>
      </aside>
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
    <div className="rounded-lg border p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-medium">{type.name}</div>
          <div className="text-muted-foreground text-xs">
            {soldOut ? "Sold out" : type.remaining <= 10 ? `Only ${type.remaining} left` : `${type.remaining} available`}
          </div>
        </div>
        <div className="font-semibold">{formatPrice(type.priceCents)}</div>
      </div>
      {!soldOut && !disabled && (
        <div className="mt-3 flex items-center gap-2">
          <div className="flex items-center rounded-md border">
            <Button variant="ghost" size="icon-sm" aria-label="Fewer" disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)}>
              <Minus />
            </Button>
            <span className="w-8 text-center text-sm tabular-nums">{quantity}</span>
            <Button variant="ghost" size="icon-sm" aria-label="More" disabled={quantity >= max} onClick={() => setQuantity((q) => q + 1)}>
              <Plus />
            </Button>
          </div>
          <Button className="flex-1" onClick={book} disabled={busy}>
            {busy ? "Booking…" : type.priceCents ? `Book · ${formatMoney(type.priceCents * quantity)}` : "Reserve"}
          </Button>
        </div>
      )}
      {error ? <div className="mt-3"><ErrorAlert error={error} title="Booking failed" /></div> : null}
    </div>
  )
}
