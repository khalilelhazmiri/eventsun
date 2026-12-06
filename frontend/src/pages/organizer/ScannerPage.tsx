import { useCallback, useRef, useState, type FormEvent, type ReactNode } from "react"
import { useParams } from "react-router-dom"
import { Scanner, type IDetectedBarcode } from "@yudiel/react-qr-scanner"
import { CheckCircle2, CircleAlert, CircleX, Keyboard, ScanLine } from "lucide-react"
import { BackLink } from "@/components/common"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api, ApiError } from "@/lib/api"
import { formatDateTime } from "@/lib/format"
import type { EventItem, Ticket } from "@/lib/types"
import { useApi } from "@/lib/use-api"
import { cn } from "@/lib/utils"

type Result = "checked_in" | "already_checked_in" | "wrong_event" | "invalid"

interface ScanOutcome {
  result: Result
  message: string
  ticket?: Ticket
  at: number
}

const styles: Record<Result, { className: string; icon: ReactNode; title: string }> = {
  checked_in: { className: "bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-emerald-600/30", icon: <CheckCircle2 />, title: "Valid — let them in" },
  already_checked_in: { className: "bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-amber-500/30", icon: <CircleAlert />, title: "Already used" },
  wrong_event: { className: "bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-rose-600/30", icon: <CircleX />, title: "Wrong event" },
  invalid: { className: "bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-rose-600/30", icon: <CircleX />, title: "Invalid ticket" },
}

/** Ignore the same QR held in front of the camera for this long. */
const REPEAT_WINDOW_MS = 3000

export default function ScannerPage() {
  const { id } = useParams()
  const { data: event } = useApi((signal) => api<EventItem>(`/events/${id}`, { signal }), [id])
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null)
  const [history, setHistory] = useState<ScanOutcome[]>([])
  const [manual, setManual] = useState("")
  const [cameraError, setCameraError] = useState<string | null>(null)
  const busy = useRef(false)
  const last = useRef<{ code: string; at: number } | null>(null)

  const validate = useCallback(
    async (raw: string, force = false) => {
      const code = raw.trim().toLowerCase()
      const repeated = last.current?.code === code && Date.now() - last.current.at < REPEAT_WINDOW_MS
      if (!code || busy.current || (repeated && !force)) return
      busy.current = true
      last.current = { code, at: Date.now() }

      let next: ScanOutcome
      try {
        const res = await api<{ result: Result; message: string; ticket: Ticket }>(`/organizer/events/${id}/check-in`, {
          method: "POST",
          body: { code },
        })
        next = { ...res, at: Date.now() }
      } catch (err) {
        const data = err instanceof ApiError ? err.data : {}
        next = {
          result: (data.result as Result) ?? "invalid",
          message: err instanceof Error ? err.message : "Check-in failed",
          ticket: data.ticket as Ticket | undefined,
          at: Date.now(),
        }
      }
      setOutcome(next)
      setHistory((h) => [next, ...h].slice(0, 8))
      navigator.vibrate?.(next.result === "checked_in" ? 80 : [60, 60, 60])
      busy.current = false
    },
    [id],
  )

  const onScan = useCallback(
    (codes: IDetectedBarcode[]) => {
      if (codes[0]) void validate(codes[0].rawValue)
    },
    [validate],
  )

  const submitManual = (e: FormEvent) => {
    e.preventDefault()
    void validate(manual, true)
    setManual("")
  }

  const style = outcome ? styles[outcome.result] : null

  return (
    <div className="mx-auto max-w-xl">
      <BackLink to={`/organizer/events/${id}/attendees`}>Attendees</BackLink>
      <div className="mb-6 flex items-center gap-3">
        <div className="from-primary to-brand-2 grid size-11 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md shadow-primary/30">
          <ScanLine className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Check-in</h1>
          <p className="text-muted-foreground text-sm">{event?.title ?? "…"}</p>
        </div>
        {!cameraError && (
          <span className="ml-auto flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" /> Live
          </span>
        )}
      </div>

      <div className="relative overflow-hidden rounded-[2rem] border-4 border-zinc-900 bg-black shadow-2xl dark:border-zinc-800">
        {cameraError ? (
          <div className="p-6 text-sm text-white/80">{cameraError}</div>
        ) : (
          <Scanner
            onScan={onScan}
            onError={(e) => setCameraError(`Camera unavailable (${e.message || "permission denied"}). Use manual entry below.`)}
            formats={["qr_code"]}
            allowMultiple
            scanDelay={600}
            sound={false}
            components={{ finder: false }}
          />
        )}
        {!cameraError && (
          <div className="pointer-events-none absolute inset-[12%]">
            {["top-0 left-0 border-t-4 border-l-4 rounded-tl-2xl", "top-0 right-0 border-t-4 border-r-4 rounded-tr-2xl", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-2xl"].map((c) => (
              <span key={c} className={cn("border-primary absolute size-10", c)} />
            ))}
            <span className="via-primary animate-scan absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent to-transparent shadow-[0_0_12px_2px] shadow-primary/60" />
          </div>
        )}
      </div>

      {outcome && style && (
        <div
          key={outcome.at}
          className={cn("animate-in fade-in zoom-in-95 mt-4 rounded-3xl p-5 shadow-lg [&_svg]:size-9", style.className)}
          role="status"
          aria-live="assertive"
        >
          <div className="flex items-center gap-3">
            {style.icon}
            <div>
              <div className="font-display text-2xl font-bold">{style.title}</div>
              {outcome.ticket ? (
                <div className="text-sm opacity-90">
                  {outcome.ticket.holder.name} · {outcome.ticket.ticketType.name}
                  {outcome.result === "already_checked_in" && outcome.ticket.checkedInAt && <> · at {formatDateTime(outcome.ticket.checkedInAt)}</>}
                </div>
              ) : (
                <div className="text-sm opacity-90">{outcome.message}</div>
              )}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={submitManual} className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <Keyboard className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
          <Input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="Or type the ticket code"
            aria-label="Ticket code"
            className="pl-10 font-mono"
          />
        </div>
        <Button type="submit" variant="outline" className="h-11">
          Check
        </Button>
      </form>

      {history.length > 1 && (
        <div className="bg-card mt-6 rounded-3xl border p-5">
          <h2 className="mb-3 text-sm font-semibold">Recent scans</h2>
          <div className="grid gap-1 text-sm">
            {history.slice(1).map((h) => (
              <div key={h.at} className="hover:bg-muted/50 flex items-center gap-3 rounded-xl px-2 py-2">
                <span
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    h.result === "checked_in" ? "bg-emerald-500" : h.result === "already_checked_in" ? "bg-amber-500" : "bg-rose-500",
                  )}
                />
                <span className="flex-1 truncate">{h.ticket?.holder.name ?? "Unknown code"}</span>
                <span className="text-muted-foreground text-xs">{styles[h.result].title}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
