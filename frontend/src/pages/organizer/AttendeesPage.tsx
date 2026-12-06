import { useMemo, useState, type ReactNode } from "react"
import { Link, useParams } from "react-router-dom"
import { QrCode, Search, Users } from "lucide-react"
import { BackLink, EmptyState, ErrorAlert, PageHeader, Spinner } from "@/components/common"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { formatDateTime, formatMoney } from "@/lib/format"
import type { EventItem, EventStats, Ticket } from "@/lib/types"
import { useApi } from "@/lib/use-api"

export default function AttendeesPage() {
  const { id } = useParams()
  const [filter, setFilter] = useState("")
  const { data, error, loading } = useApi(
    (signal) =>
      Promise.all([
        api<{ stats: EventStats; attendees: Ticket[] }>(`/organizer/events/${id}/attendees`, { signal }),
        api<EventItem>(`/events/${id}`, { signal }),
      ]).then(([list, event]) => ({ ...list, event })),
    [id],
  )

  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase()
    return (data?.attendees ?? []).filter(
      (t) => !q || t.holder.name.toLowerCase().includes(q) || t.holder.email.includes(q) || t.code.startsWith(q),
    )
  }, [data, filter])

  if (loading && !data) return <Spinner />
  if (error) return <ErrorAlert error={error} />
  if (!data) return null

  return (
    <div>
      <BackLink to="/organizer">Dashboard</BackLink>
      <PageHeader
        title={data.event.title}
        eyebrow="Attendees"
        description={
          <span className="flex flex-wrap gap-2 pt-1">
            <Pill>{data.stats.sold} tickets</Pill>
            <Pill>{data.stats.checkedIn} checked in</Pill>
            <Pill>{formatMoney(data.stats.revenueCents)}</Pill>
          </span>
        }
        actions={
          <Button variant="gradient" size="lg" asChild>
            <Link to={`/organizer/events/${id}/scan`}>
              <QrCode /> Open scanner
            </Link>
          </Button>
        }
      />
      {data.attendees.length === 0 ? (
        <EmptyState icon={<Users />} title="No tickets sold yet" />
      ) : (
        <div className="bg-card overflow-hidden rounded-3xl border">
          <div>
            <div className="border-b p-4">
              <div className="relative max-w-sm">
                <Search className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                <Input placeholder="Filter by name, email or code…" value={filter} onChange={(e) => setFilter(e.target.value)} className="pl-10" />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-muted-foreground bg-muted/40 border-b text-left text-xs tracking-wide uppercase">
                  <tr>
                    <th className="px-5 py-3 font-medium">Attendee</th>
                    <th className="px-4 py-2 font-medium">Ticket</th>
                    <th className="px-4 py-2 font-medium">Purchased</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t) => (
                    <tr key={t.id} className="hover:bg-muted/30 border-b transition-colors last:border-0">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="from-primary/20 to-brand-2/20 grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br text-xs font-semibold">
                            {t.holder.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium">{t.holder.name}</div>
                            <div className="text-muted-foreground text-xs">{t.holder.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {t.ticketType.name}
                        <div className="text-muted-foreground font-mono text-xs">{t.code.slice(0, 8)}…</div>
                      </td>
                      <td className="text-muted-foreground px-4 py-3">{formatDateTime(t.purchasedAt)}</td>
                      <td className="px-4 py-3">
                        {t.status === "checked_in" ? (
                          <Badge variant="success" title={t.checkedInAt ? formatDateTime(t.checkedInAt) : undefined}>
                            Checked in
                          </Badge>
                        ) : (
                          <Badge variant="muted">Not yet</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Pill({ children }: { children: ReactNode }) {
  return <span className="bg-muted text-foreground rounded-full px-3 py-1 text-xs font-medium">{children}</span>
}
