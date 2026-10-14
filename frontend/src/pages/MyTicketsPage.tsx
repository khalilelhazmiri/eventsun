import { useMemo, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { QRCodeSVG } from "qrcode.react"
import { CheckCircle2, MapPin, Ticket as TicketIcon } from "lucide-react"
import { EmptyState, ErrorAlert, PageHeader, Spinner } from "@/components/common"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { formatDateRange, formatDateTime, formatPrice } from "@/lib/format"
import type { Ticket } from "@/lib/types"
import { useApi } from "@/lib/use-api"
import { cn } from "@/lib/utils"

export default function MyTicketsPage() {
  const justBooked = (useLocation().state as { justBooked?: number } | null)?.justBooked
  const [showPast, setShowPast] = useState(false)
  const [now] = useState(() => Date.now())
  const { data, error, loading } = useApi((signal) => api<Ticket[]>("/me/tickets", { signal }), [])

  const groups = useMemo(() => {
    const byEvent = new Map<number, Ticket[]>()
    for (const t of data ?? []) {
      if (new Date(t.event.endDate).getTime() < now !== showPast) continue
      byEvent.set(t.event.id, [...(byEvent.get(t.event.id) ?? []), t])
    }
    return [...byEvent.values()]
  }, [data, showPast, now])

  return (
    <div>
      <PageHeader
        title="My tickets"
        description="Show the QR code at the entrance. Each code works once."
        actions={
          <Button variant="outline" size="sm" onClick={() => setShowPast((v) => !v)}>
            {showPast ? "Upcoming" : "Past events"}
          </Button>
        }
      />
      {justBooked && (
        <Alert className="mb-6 border-emerald-200 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 />
          <AlertTitle>
            You're in! {justBooked} ticket{justBooked > 1 ? "s" : ""} added below.
          </AlertTitle>
        </Alert>
      )}
      <ErrorAlert error={error} />
      {loading && !data ? (
        <Spinner />
      ) : groups.length === 0 ? (
        <EmptyState icon={<TicketIcon />} title={showPast ? "No past tickets" : "No upcoming tickets"}>
          <Link to="/" className="underline">
            Find something to do
          </Link>
        </EmptyState>
      ) : (
        <div className="grid gap-10">
          {groups.map((tickets) => {
            const event = tickets[0].event
            return (
              <section key={event.id}>
                <Link to={`/events/${event.slug}`} className="text-lg font-semibold hover:underline">
                  {event.title}
                </Link>
                <p className="text-muted-foreground mb-4 flex flex-wrap items-center gap-x-3 text-sm">
                  <span>{formatDateRange(event.startDate, event.endDate)}</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5" />
                    {event.location}
                  </span>
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {tickets.map((t) => (
                    <TicketCard key={t.id} ticket={t} />
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

function TicketCard({ ticket }: { ticket: Ticket }) {
  const used = ticket.status === "checked_in"
  return (
    <div className="bg-card flex flex-col items-center rounded-xl border p-5 text-center shadow-xs">
      <div className="flex w-full items-center justify-between">
        <span className="text-sm font-medium">{ticket.ticketType.name}</span>
        {used ? <Badge variant="muted">Used</Badge> : <Badge variant="success">Valid</Badge>}
      </div>
      <div className={cn("my-4 rounded-lg bg-white p-3", used && "opacity-30")}>
        <QRCodeSVG value={ticket.code} size={168} level="M" aria-label={`QR code for ticket ${ticket.code}`} />
      </div>
      <code className="text-muted-foreground text-[11px] break-all">{ticket.code}</code>
      <p className="text-muted-foreground mt-2 text-xs">
        {used && ticket.checkedInAt ? `Checked in ${formatDateTime(ticket.checkedInAt)}` : formatPrice(ticket.ticketType.priceCents)}
      </p>
    </div>
  )
}
