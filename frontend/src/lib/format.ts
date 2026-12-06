const currency = import.meta.env.VITE_CURRENCY || "MAD"

const money = new Intl.NumberFormat(undefined, { style: "currency", currency })
const day = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })
const time = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" })
const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })

export const formatPrice = (cents: number) => (cents === 0 ? "Free" : money.format(cents / 100))
export const formatMoney = (cents: number) => money.format(cents / 100)
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

export function formatDateRange(startIso: string, endIso: string): string {
  const start = new Date(startIso)
  const end = new Date(endIso)
  if (start.toDateString() === end.toDateString()) {
    return `${day.format(start)} · ${time.format(start)} – ${time.format(end)}`
  }
  return `${day.format(start)} ${time.format(start)} → ${day.format(end)} ${time.format(end)}`
}

export function monthBadge(iso: string): { month: string; day: string } {
  const d = new Date(iso)
  return {
    month: d.toLocaleString(undefined, { month: "short" }).toUpperCase(),
    day: String(d.getDate()),
  }
}

/** ISO string -> value for <input type="datetime-local"> in local time. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const dayShort = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" })

/** "Sat, 14 Dec · 20:00" */
export const formatTime = (iso: string) => `${dayShort.format(new Date(iso))} · ${time.format(new Date(iso))}`

/** Human countdown such as "in 3 days" / "tomorrow" / "today". */
export function relativeDay(iso: string, now = Date.now()): string {
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" })
  const startOf = (t: number) => new Date(new Date(t).toDateString()).getTime()
  const days = Math.round((startOf(new Date(iso).getTime()) - startOf(now)) / 86_400_000)
  if (Math.abs(days) < 45) return rtf.format(days, "day")
  return rtf.format(Math.round(days / 30), "month")
}
