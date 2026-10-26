import { Link } from "react-router-dom"
import { CalendarPlus, CalendarRange, Pencil, QrCode, Users } from "lucide-react"
import { EmptyState, ErrorAlert, PageHeader, Spinner } from "@/components/common"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { formatDateTime, formatMoney } from "@/lib/format"
import type { OrganizerEvent } from "@/lib/types"
import { useApi } from "@/lib/use-api"

interface DashboardData {
  events: OrganizerEvent[]
  totals: { events: number; sold: number; checkedIn: number; revenueCents: number }
}

export default function DashboardPage() {
  const { data, error, loading } = useApi((signal) => api<DashboardData>("/organizer/events", { signal }), [])

  return (
    <div>
      <PageHeader
        title="Organizer dashboard"
        description="Sales and check-ins across your events."
        actions={
          <Button asChild>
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
          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Events" value={data.totals.events} />
            <Stat label="Tickets sold" value={data.totals.sold} />
            <Stat
              label="Checked in"
              value={data.totals.checkedIn}
              hint={data.totals.sold ? `${Math.round((data.totals.checkedIn / data.totals.sold) * 100)}% attendance` : undefined}
            />
            <Stat label="Revenue" value={formatMoney(data.totals.revenueCents)} />
          </div>

          {data.events.length === 0 ? (
            <EmptyState icon={<CalendarRange />} title="No events yet">
              Create your first event, add ticket types, and share the link.
            </EmptyState>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Your events</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto px-0">
                <table className="w-full text-sm">
                  <thead className="text-muted-foreground border-b text-left">
                    <tr>
                      <th className="px-6 py-2 font-medium">Event</th>
                      <th className="px-3 py-2 font-medium">Sold</th>
                      <th className="px-3 py-2 font-medium">Checked in</th>
                      <th className="px-3 py-2 font-medium">Revenue</th>
                      <th className="px-6 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {data.events.map((e) => (
                      <tr key={e.id} className="border-b last:border-0">
                        <td className="px-6 py-3">
                          <Link to={`/events/${e.slug}`} className="font-medium hover:underline">
                            {e.title}
                          </Link>
                          <div className="text-muted-foreground text-xs">
                            {formatDateTime(e.startDate)} · {e.location}{" "}
                            {e.past && (
                              <Badge variant="muted" className="ml-1">
                                Ended
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3 tabular-nums">
                          {e.sold} / {e.capacity}
                          <Progress value={e.capacity ? e.sold / e.capacity : 0} />
                        </td>
                        <td className="px-3 py-3 tabular-nums">{e.checkedIn}</td>
                        <td className="px-3 py-3 tabular-nums">{formatMoney(e.revenueCents)}</td>
                        <td className="px-6 py-3">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon-sm" asChild aria-label="Edit event">
                              <Link to={`/organizer/events/${e.id}/edit`}>
                                <Pencil />
                              </Link>
                            </Button>
                            <Button variant="ghost" size="icon-sm" asChild aria-label="Attendees">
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
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </>
      ) : null}
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card className="gap-1 py-5">
      <CardHeader className="px-5">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      {hint && <CardContent className="text-muted-foreground px-5 text-xs">{hint}</CardContent>}
    </Card>
  )
}

function Progress({ value }: { value: number }) {
  return (
    <div className="bg-muted mt-1 h-1.5 w-20 overflow-hidden rounded-full">
      <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min(100, value * 100)}%` }} />
    </div>
  )
}
