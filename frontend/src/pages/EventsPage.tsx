import { useDeferredValue, useState } from "react"
import { CalendarX, Search } from "lucide-react"
import EventCard from "@/components/EventCard"
import { EmptyState, ErrorAlert } from "@/components/common"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { apiCollection } from "@/lib/api"
import { useApi } from "@/lib/use-api"
import type { EventItem } from "@/lib/types"

export default function EventsPage() {
  const [search, setSearch] = useState("")
  const [showPast, setShowPast] = useState(false)
  const query = useDeferredValue(search.trim())

  const { data, error, loading } = useApi(
    (signal) => {
      const params = new URLSearchParams({ itemsPerPage: "30" })
      if (query) params.set("title", query)
      if (showPast) {
        params.set("endDate[strictly_before]", new Date().toISOString())
        params.set("order[startDate]", "desc")
      } else {
        params.set("endDate[after]", new Date().toISOString())
      }
      return apiCollection<EventItem>(`/events?${params}`, signal)
    },
    [query, showPast],
  )

  return (
    <div>
      <section className="from-primary/15 mb-10 rounded-2xl bg-gradient-to-br via-amber-50 to-rose-50 px-6 py-12 sm:px-10 dark:via-transparent dark:to-transparent">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">Find your next sunny-side experience.</h1>
        <p className="text-muted-foreground mt-3 max-w-xl text-lg">
          Book tickets in seconds, carry them as QR codes, and walk straight in.
        </p>
        <div className="relative mt-6 max-w-md">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events…"
            aria-label="Search events"
            className="bg-background h-11 pl-9"
          />
        </div>
      </section>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">{showPast ? "Past events" : "Upcoming events"}</h2>
        <Button variant="ghost" size="sm" onClick={() => setShowPast((v) => !v)}>
          {showPast ? "Show upcoming" : "Show past events"}
        </Button>
      </div>

      <ErrorAlert error={error} title="Couldn't load events" />

      {loading && !data ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <EmptyState icon={<CalendarX />} title="No events found">
          {query ? "Try a different search." : "Check back soon — organizers are cooking something up."}
        </EmptyState>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data?.items.map((event) => <EventCard key={event.id} event={event} />)}
        </div>
      )}
    </div>
  )
}
