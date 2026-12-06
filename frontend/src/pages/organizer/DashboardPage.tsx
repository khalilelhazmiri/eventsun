import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { CalendarPlus, CalendarRange, Coins, Pencil, QrCode, ScanLine, Ticket, Users } from "lucide-react"
import { EmptyState, ErrorAlert, PageHeader, Spinner } from "@/components/common"
import { EventCover } from "@/components/EventCard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/auth"
import { api } from "@/lib/api"
import { formatMoney, formatTime } from "@/lib/format"
import type { OrganizerEvent } from "@/lib/types"
import { useApi } from "@/lib/use-api"
import { cn } from "@/lib/utils"

interface DashboardData {
  events: OrganizerEvent[]
  totals: { events: number; sold: number; checkedIn: number; revenueCents: number }
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { data, error, loading } = useApi((signal) => api<DashboardData>("/organizer/events", { signal }), [])
  const firstName = user?.fullName.split(" ")[0]

  return (
    <div>
      <PageHeader
        eyebrow="Organizer"
        title={<>Hey {firstName} 👋</>}
        description="Here's how your events are selling and who's through the door."
        actions={
          <Button variant="gradient" size="lg" asChild>
            <Link to="/organizer/events/new">
              <CalendarPlus /> New event
            </Link>
          </Button>
        }
      />
      <ErrorAlert error={error} />
      {loading && !data ? (
        <Spinner />
      ) : data ? (
        <>
          <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={<CalendarRange />} tone="bg-sky-500" label="Events" value={data.totals.events} />
            <Stat icon={<Ticket />} tone="bg-primary" label="Tickets sold" value={data.totals.sold} />
            <Stat
              icon={<ScanLine />}
              tone="bg-emerald-500"
              label="Checked in"
              value={data.totals.checkedIn}
              hint={data.totals.sold ? `${Math.round((data.totals.checkedIn / data.totals.sold) * 100)}% attendance` : undefined}
            />
            <Stat icon={<Coins />} tone="bg-brand-2" label="Revenue" value={formatMoney(data.totals.revenueCents)} />
          </div>

          <h2 className="mb-4 text-xl font-semibold">Your events</h2>
          {data.events.length === 0 ? (
            <EmptyState icon={<CalendarRange />} title="No events yet">
              Create your first event, add ticket types, and share the link.
            </EmptyState>
          ) : (
            <div className="grid gap-3">
              {data.events.map((e) => {
                const pct = e.capacity ? Math.min(100, Math.round((e.sold / e.capacity) * 100)) : 0
                return (
                  <div
                    key={e.id}
                    className="bg-card group flex flex-wrap items-center gap-4 rounded-2xl border p-3 pr-4 transition-shadow hover:shadow-lg hover:shadow-black/[0.04] md:flex-nowrap"
                  >
                    <EventCover id={e.id} className={cn("size-16 shrink-0 rounded-xl", e.past && "grayscale")} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Link to={`/events/${e.slug}`} className="truncate font-semibold hover:underline">
                          {e.title}
                        </Link>
                        {e.past && <Badge variant="muted">Ended</Badge>}
                      </div>
                      <div className="text-muted-foreground truncate text-sm">
                        {formatTime(e.startDate)} · {e.location}
                      </div>
                    </div>

                    <div className="w-40">
                      <div className="mb-1.5 flex justify-between text-xs">
                        <span className="text-muted-foreground">Sold</span>
                        <span className="font-medium tabular-nums">
                          {e.sold}/{e.capacity}
                        </span>
                      </div>
                      <div className="bg-muted h-2 overflow-hidden rounded-full">
                        <div className="from-primary to-brand-2 h-full rounded-full bg-gradient-to-r" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <Metric label="Checked in" value={e.checkedIn} />
                    <Metric label="Revenue" value={formatMoney(e.revenueCents)} />

                    <div className="ml-auto flex gap-1">
                      <Button variant="ghost" size="icon-sm" asChild aria-label="Edit event" title="Edit">
                        <Link to={`/organizer/events/${e.id}/edit`}>
                          <Pencil />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon-sm" asChild aria-label="Attendees" title="Attendees">
                        <Link to={`/organizer/events/${e.id}/attendees`}>
                          <Users />
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/organizer/events/${e.id}/scan`}>
                          <QrCode /> Scan
                        </Link>
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}

function Stat({ icon, tone, label, value, hint }: { icon: ReactNode; tone: string; label: string; value: string | number; hint?: string }) {
  return (
    <div className="bg-card relative overflow-hidden rounded-3xl border p-5">
      <div className={cn("absolute -top-8 -right-8 size-28 rounded-full opacity-15 blur-2xl", tone)} />
      <div className={cn("mb-4 grid size-10 place-items-center rounded-xl text-white shadow-sm [&>svg]:size-5", tone)}>{icon}</div>
      <div className="text-muted-foreground text-sm">{label}</div>
      <div className="font-display mt-0.5 text-3xl font-bold tabular-nums">{value}</div>
      {hint && <div className="text-muted-foreground mt-1 text-xs">{hint}</div>}
    </div>
  )
}

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="hidden w-24 sm:block">
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="text-sm font-semibold tabular-nums">{value}</div>
    </div>
  )
}
