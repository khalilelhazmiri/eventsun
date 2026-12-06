import { useMemo, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { QRCodeSVG } from "qrcode.react"
import { CalendarDays, CheckCircle2, MapPin, PartyPopper, Ticket as TicketIcon } from "lucide-react"
import { EmptyState, ErrorAlert, PageHeader, Segmented, Spinner } from "@/components/common"
import { EventCover } from "@/components/EventCard"
import { Badge } from "@/components/ui/badge"
import { api } from "@/lib/api"
import { formatDateRange, formatDateTime, formatPrice, relativeDay } from "@/lib/format"
import type { Ticket } from "@/lib/types"
import { useApi } from "@/lib/use-api"
import { cn } from "@/lib/utils"

type When = "upcoming" | "past"

export default function MyTicketsPage() {
  const justBooked = (useLocation().state as { justBooked?: number } | null)?.justBooked
  const [when, setWhen] = useState<When>("upcoming")
  const [now] = useState(() => Date.now())
  const { data, error, loading } = useApi((signal) => api<Ticket[]>("/me/tickets", { signal }), [])

  const groups = useMemo(() => {
    const byEvent = new Map<number, Ticket[]>()
    for (const t of data ?? []) {
      if (new Date(t.event.endDate).getTime() < now !== (when === "past")) continue
      byEvent.set(t.event.id, [...(byEvent.get(t.event.id) ?? []), t])
    }
    return [...byEvent.values()]
  }, [data, when, now])

  return (
    <div>
      <PageHeader
        eyebrow="Wallet"
        title="My tickets"
        description="Show the QR code at the entrance. Each code works once."
        actions={
          <Segmented<When>
            value={when}
            onChange={setWhen}
            options={[
              { value: "upcoming", label: "Upcoming" },
              { value: "past", label: "Past" },
            ]}
          />
        }
      />
      {justBooked && (
        <div className="animate-in fade-in slide-in-from-top-2 mb-8 flex items-center gap-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
          <div className="grid size-10 place-items-center rounded-xl bg-emerald-500 text-white">
            <PartyPopper className="size-5" />
          </div>
          <div>
            <div className="font-semibold">You're in!</div>
            <div className="text-muted-foreground text-sm">
              {justBooked} ticket{justBooked > 1 ? "s" : ""} added to your wallet below.
            </div>
          </div>
        </div>
      )}
      <ErrorAlert error={error} />
      {loading && !data ? (
        <Spinner />
      ) : groups.length === 0 ? (
        <EmptyState icon={<TicketIcon />} title={when === "past" ? "No past tickets" : "No upcoming tickets"}>
          <Link to="/" className="text-primary font-medium underline-offset-4 hover:underline">
            Find something to do →
          </Link>
        </EmptyState>
      ) : (
        <div className="grid gap-12">
          {groups.map((tickets) => {
            const event = tickets[0].event
            return (
              <section key={event.id}>
                <div className="mb-5 flex flex-wrap items-center gap-4">
                  <EventCover id={event.id} className="size-14 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/events/${event.slug}`} className="font-display text-xl font-semibold hover:underline">
                      {event.title}
                    </Link>
                    <p className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays className="size-3.5" /> {formatDateRange(event.startDate, event.endDate)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="size-3.5" /> {event.location}
                      </span>
                    </p>
                  </div>
                  {when === "upcoming" && <Badge variant="outline" className="rounded-full">{relativeDay(event.startDate, now)}</Badge>}
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {tickets.map((t, i) => (
                    <TicketStub key={t.id} ticket={t} index={i + 1} total={tickets.length} />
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

function TicketStub({ ticket, index, total }: { ticket: Ticket; index: number; total: number }) {
  const used = ticket.status === "checked_in"
  return (
    <div className="bg-card relative flex flex-col overflow-hidden rounded-3xl border shadow-[0_10px_30px_-15px_rgb(0_0_0/0.15)]">
      <EventCover id={ticket.event.id} className="px-5 pt-4 pb-5 text-white">
        <div className="absolute inset-0 bg-black/15" />
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-medium tracking-widest uppercase opacity-90">Admit one</span>
          <span className="text-xs opacity-80">
            {index}/{total}
          </span>
        </div>
        <div className="font-display relative mt-1 text-xl font-bold">{ticket.ticketType.name}</div>
      </EventCover>

      {/* Perforation */}
      <div className="relative h-0">
        <div className="bg-background absolute -top-3 -left-3 size-6 rounded-full border" />
        <div className="bg-background absolute -top-3 -right-3 size-6 rounded-full border" />
      </div>

      <div className="flex flex-1 flex-col items-center px-5 pt-6 pb-5 text-center">
        <div className={cn("relative rounded-2xl border bg-white p-3 shadow-sm", used && "opacity-25")}>
          <QRCodeSVG value={ticket.code} size={168} level="M" aria-label={`QR code for ticket ${ticket.code}`} />
        </div>
        {used && (
          <div className="absolute top-[52%] rotate-[-12deg] rounded-xl border-4 border-emerald-600 px-4 py-1 font-display text-2xl font-extrabold tracking-wider text-emerald-600 uppercase dark:border-emerald-400 dark:text-emerald-400">
            Checked in
          </div>
        )}
        <code className="text-muted-foreground mt-4 font-mono text-[11px] break-all">{ticket.code}</code>
        <div className="mt-4 flex w-full items-center justify-between border-t border-dashed pt-3 text-xs">
          {used ? (
            <span className="text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="size-3.5 text-emerald-600" />
              {ticket.checkedInAt ? formatDateTime(ticket.checkedInAt) : "Used"}
            </span>
          ) : (
            <Badge variant="success">Valid</Badge>
          )}
          <span className="font-semibold">{formatPrice(ticket.ticketType.priceCents)}</span>
        </div>
      </div>
    </div>
  )
}
