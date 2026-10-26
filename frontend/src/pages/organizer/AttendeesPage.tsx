import { useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, QrCode, Users } from "lucide-react"
import { EmptyState, ErrorAlert, PageHeader, Spinner } from "@/components/common"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/organizer">
          <ArrowLeft /> Dashboard
        </Link>
      </Button>
      <PageHeader
        title={data.event.title}
        description={`${data.stats.sold} tickets · ${data.stats.checkedIn} checked in · ${formatMoney(data.stats.revenueCents)}`}
        actions={
          <Button asChild>
            <Link to={`/organizer/events/${id}/scan`}>
              <QrCode /> Open scanner
            </Link>
          </Button>
        }
      />
      {data.attendees.length === 0 ? (
        <EmptyState icon={<Users />} title="No tickets sold yet" />
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <div className="border-b p-4">
              <Input placeholder="Filter by name, email or code…" value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-sm" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-muted-foreground border-b text-left">
                  <tr>
                    <th className="px-4 py-2 font-medium">Attendee</th>
                    <th className="px-4 py-2 font-medium">Ticket</th>
                    <th className="px-4 py-2 font-medium">Purchased</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t) => (
                    <tr key={t.id} className="border-b last:border-0">
                      <td className="px-4 py-3">
                        <div className="font-medium">{t.holder.name}</div>
                        <div className="text-muted-foreground text-xs">{t.holder.email}</div>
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
          </CardContent>
        </Card>
      )}
    </div>
  )
}
