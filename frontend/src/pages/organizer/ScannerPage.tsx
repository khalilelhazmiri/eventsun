import { useCallback, useRef, useState, type FormEvent, type ReactNode } from "react"
import { Link, useParams } from "react-router-dom"
import { Scanner, type IDetectedBarcode } from "@yudiel/react-qr-scanner"
import { ArrowLeft, CheckCircle2, CircleAlert, CircleX, Keyboard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  checked_in: { className: "bg-emerald-600 text-white", icon: <CheckCircle2 />, title: "Valid — let them in" },
  already_checked_in: { className: "bg-amber-500 text-white", icon: <CircleAlert />, title: "Already used" },
  wrong_event: { className: "bg-rose-600 text-white", icon: <CircleX />, title: "Wrong event" },
  invalid: { className: "bg-rose-600 text-white", icon: <CircleX />, title: "Invalid ticket" },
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
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to={`/organizer/events/${id}/attendees`}>
          <ArrowLeft /> Attendees
        </Link>
      </Button>
      <h1 className="text-2xl font-semibold tracking-tight">Check-in</h1>
      <p className="text-muted-foreground mb-6">{event?.title ?? "…"}</p>

      <div className="overflow-hidden rounded-2xl border bg-black">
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
          />
        )}
      </div>

      {outcome && style && (
        <div
          key={outcome.at}
          className={cn("animate-in fade-in zoom-in-95 mt-4 rounded-2xl p-5 [&_svg]:size-8", style.className)}
          role="status"
          aria-live="assertive"
        >
          <div className="flex items-center gap-3">
            {style.icon}
            <div>
              <div className="text-xl font-bold">{style.title}</div>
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
          <Keyboard className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="Or type the ticket code"
            aria-label="Ticket code"
            className="pl-9 font-mono"
          />
        </div>
        <Button type="submit" variant="outline">
          Check
        </Button>
      </form>

      {history.length > 1 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">Recent scans</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {history.slice(1).map((h) => (
              <div key={h.at} className="flex justify-between gap-2">
                <span>{h.ticket?.holder.name ?? "Unknown code"}</span>
                <span className="text-muted-foreground">{styles[h.result].title}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
