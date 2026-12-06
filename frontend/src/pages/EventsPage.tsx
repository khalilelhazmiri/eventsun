import { useDeferredValue, useState } from "react"
import { CalendarX, QrCode, Search, Sparkles, Ticket, Zap } from "lucide-react"
import EventCard from "@/components/EventCard"
import { EmptyState, ErrorAlert, Segmented } from "@/components/common"
import { Skeleton } from "@/components/ui/skeleton"
import { apiCollection } from "@/lib/api"
import { useApi } from "@/lib/use-api"
import type { EventItem } from "@/lib/types"

type When = "upcoming" | "past"

export default function EventsPage() {
  const [search, setSearch] = useState("")
  const [when, setWhen] = useState<When>("upcoming")
  const query = useDeferredValue(search.trim())

  const { data, error, loading } = useApi(
    (signal) => {
      const params = new URLSearchParams({ itemsPerPage: "30" })
      if (query) params.set("title", query)
      if (when === "past") {
        params.set("endDate[strictly_before]", new Date().toISOString())
        params.set("order[startDate]", "desc")
      } else {
        params.set("endDate[after]", new Date().toISOString())
      }
      return apiCollection<EventItem>(`/events?${params}`, signal)
    },
    [query, when],
  )

  return (
    <div>
      <Hero search={search} onSearch={setSearch} />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold sm:text-3xl">{when === "past" ? "Past events" : "Happening soon"}</h2>
          <p className="text-muted-foreground text-sm">
            {data ? `${data.total} event${data.total === 1 ? "" : "s"}` : " "}
            {query && <> matching “{query}”</>}
          </p>
        </div>
        <Segmented<When>
          value={when}
          onChange={setWhen}
          options={[
            { value: "upcoming", label: "Upcoming" },
            { value: "past", label: "Past" },
          ]}
        />
      </div>

      <ErrorAlert error={error} title="Couldn't load events" />

      {loading && !data ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-3xl border p-2">
              <Skeleton className="aspect-[16/10] rounded-2xl" />
              <div className="grid gap-2 p-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <EmptyState icon={<CalendarX />} title="No events found">
          {query ? "Try a different search." : "Check back soon — organizers are cooking something up."}
        </EmptyState>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data?.items.map((event, i) => (
            <div key={event.id} className="animate-in fade-in slide-in-from-bottom-3 fill-mode-both" style={{ animationDelay: `${i * 50}ms` }}>
              <EventCard event={event} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Hero({ search, onSearch }: { search: string; onSearch: (v: string) => void }) {
  return (
    <section className="relative isolate mb-14 overflow-hidden rounded-[2rem] border px-6 pt-16 pb-12 sm:px-12 sm:pt-20">
      {/* Animated colour blobs */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="bg-primary/35 animate-float absolute -top-24 -left-16 size-96 rounded-full blur-3xl" />
        <div className="bg-brand-2/30 animate-float absolute -right-20 top-10 size-96 rounded-full blur-3xl [animation-delay:-5s]" />
        <div className="animate-float absolute -bottom-32 left-1/3 size-80 rounded-full bg-amber-300/40 blur-3xl [animation-delay:-9s] dark:bg-amber-500/20" />
        <div className="bg-dots absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)] opacity-50" />
      </div>

      <div className="glass mb-6 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
        <Sparkles className="text-primary size-3.5" />
        QR tickets · instant check-in
      </div>

      <h1 className="max-w-3xl text-5xl leading-[1.02] font-extrabold sm:text-7xl">
        Find your next <span className="text-gradient">sunny&#8209;side</span> experience.
      </h1>
      <p className="text-muted-foreground mt-5 max-w-xl text-lg">
        Concerts, workshops and meetups near you. Book in seconds, keep your ticket on your phone, walk straight in.
      </p>

      <label className="glass group mt-8 flex max-w-xl items-center gap-3 rounded-2xl p-2 pl-4 shadow-xl shadow-black/5 transition focus-within:ring-4 focus-within:ring-ring/20">
        <Search className="text-muted-foreground size-5 shrink-0" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search concerts, workshops, festivals…"
          aria-label="Search events"
          className="placeholder:text-muted-foreground h-11 min-w-0 flex-1 bg-transparent text-base outline-none"
        />
        <kbd className="bg-muted text-muted-foreground hidden rounded-lg px-2 py-1 font-mono text-xs sm:block">⏎</kbd>
      </label>

      <ul className="text-muted-foreground mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm">
        {[
          { icon: <Zap />, text: "Book in under 30 seconds" },
          { icon: <Ticket />, text: "Tickets live in your wallet" },
          { icon: <QrCode />, text: "One scan at the door" },
        ].map((f) => (
          <li key={f.text} className="flex items-center gap-2 [&>svg]:text-primary [&>svg]:size-4">
            {f.icon}
            {f.text}
          </li>
        ))}
      </ul>
    </section>
  )
}
