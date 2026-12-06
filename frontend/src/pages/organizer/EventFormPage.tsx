import { useEffect, useState, type FormEvent } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { Plus, Ticket, Trash2 } from "lucide-react"
import { BackLink, ErrorAlert, Field, PageHeader, Spinner } from "@/components/common"
import { EventCover } from "@/components/EventCard"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/context/auth"
import { api, ApiError } from "@/lib/api"
import { formatPrice, toLocalInput } from "@/lib/format"
import type { EventItem, TicketType } from "@/lib/types"
import { useApi } from "@/lib/use-api"

const emptyForm = { title: "", description: "", location: "", startDate: "", endDate: "" }

export default function EventFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { user } = useAuth()

  const {
    data: event,
    error: loadError,
    loading,
    reload,
  } = useApi((signal) => (id ? api<EventItem>(`/events/${id}`, { signal }) : Promise.resolve(null)), [id])

  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<unknown>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title,
        description: event.description,
        location: event.location,
        startDate: toLocalInput(event.startDate),
        endDate: toLocalInput(event.endDate),
      })
    } else if (!id) {
      setForm(emptyForm)
    }
  }, [event, id])

  if (isEdit && loading && !event) return <Spinner />
  if (loadError) return <ErrorAlert error={loadError} />
  if (event && user && event.organizerId !== user.id) return <ErrorAlert error="You can only edit your own events." />

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setFieldErrors({})
    const body = {
      ...form,
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
    }
    try {
      if (isEdit) {
        await api<EventItem>(`/events/${id}`, { method: "PATCH", body, format: "jsonld" })
        reload()
      } else {
        const created = await api<EventItem>("/events", { method: "POST", body, format: "jsonld" })
        navigate(`/organizer/events/${created.id}/edit`, { replace: true })
      }
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setFieldErrors(err.fieldErrors)
      else setError(err)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm("Delete this event? This cannot be undone.")) return
    try {
      await api(`/events/${id}`, { method: "DELETE" })
      navigate("/organizer")
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink to="/organizer">Dashboard</BackLink>
      <PageHeader
        eyebrow={isEdit ? "Edit event" : "New event"}
        title={isEdit ? (event?.title ?? "Edit event") : "Create an event"}
        description={isEdit ? "Update the details or manage ticket types below." : "Start with the basics — you'll add ticket types next."}
        actions={
          event && (
            <Button variant="outline" asChild>
              <Link to={`/events/${event.slug}`}>View public page</Link>
            </Button>
          )
        }
      />

      <Card className="overflow-hidden pt-0">
        {event && <EventCover id={event.id} className="h-24" />}
        <form onSubmit={submit} className={event ? "" : "pt-6"}>
          <CardContent className="grid gap-5">
            <Field id="title" label="Title" error={fieldErrors.title}>
              <Input id="title" required maxLength={255} value={form.title} onChange={set("title")} />
            </Field>
            <Field id="description" label="Description" error={fieldErrors.description}>
              <Textarea id="description" required rows={5} value={form.description} onChange={set("description")} />
            </Field>
            <Field id="location" label="Location" error={fieldErrors.location}>
              <Input id="location" required maxLength={255} value={form.location} onChange={set("location")} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="startDate" label="Starts" error={fieldErrors.startDate}>
                <Input id="startDate" type="datetime-local" required value={form.startDate} onChange={set("startDate")} />
              </Field>
              <Field id="endDate" label="Ends" error={fieldErrors.endDate}>
                <Input id="endDate" type="datetime-local" required min={form.startDate} value={form.endDate} onChange={set("endDate")} />
              </Field>
            </div>
            <ErrorAlert error={error} />
          </CardContent>
          <CardFooter className="bg-muted/30 mt-6 justify-between border-t pt-6">
            {isEdit ? (
              <Button type="button" variant="ghost" className="text-destructive" onClick={remove}>
                <Trash2 /> Delete event
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" variant="gradient" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save changes" : "Create event"}
            </Button>
          </CardFooter>
        </form>
      </Card>

      {event && <TicketTypesEditor event={event} onChange={reload} />}
    </div>
  )
}

function TicketTypesEditor({ event, onChange }: { event: EventItem; onChange: () => void }) {
  const [draft, setDraft] = useState({ name: "", price: "", quantity: "" })
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<unknown>) => {
    setError(null)
    try {
      await action()
      onChange()
      return true
    } catch (err) {
      setError(err)
      return false
    }
  }

  const add = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const ok = await run(() =>
      api("/ticket_types", {
        method: "POST",
        format: "jsonld",
        body: {
          name: draft.name,
          priceCents: Math.round(Number(draft.price || 0) * 100),
          quantity: Number(draft.quantity),
          event: `/api/events/${event.id}`,
        },
      }),
    )
    if (ok) setDraft({ name: "", price: "", quantity: "" })
    setBusy(false)
  }

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Ticket className="text-primary size-5" /> Ticket types
        </CardTitle>
        <CardDescription>Set a price of 0 for free tickets. Capacity can grow anytime but never below what's sold.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {event.ticketTypes.map((type: TicketType) => (
          <div key={type.id} className="bg-muted/30 flex flex-wrap items-center gap-3 rounded-2xl border p-3 pl-4">
            <div className="min-w-40 flex-1">
              <div className="font-medium">{type.name}</div>
              <div className="text-muted-foreground text-xs">
                {formatPrice(type.priceCents)} · {type.sold} sold
              </div>
            </div>
            <label className="text-muted-foreground flex items-center gap-2 text-sm">
              Capacity
              <Input
                type="number"
                min={Math.max(1, type.sold)}
                defaultValue={type.quantity}
                className="w-24"
                onBlur={(e) => {
                  const quantity = Number(e.target.value)
                  if (quantity !== type.quantity) {
                    run(() => api(`/ticket_types/${type.id}`, { method: "PATCH", body: { quantity }, format: "jsonld" }))
                  }
                }}
              />
            </label>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${type.name}`}
              title={type.sold > 0 ? "Already sold — lower capacity instead" : undefined}
              disabled={type.sold > 0}
              onClick={() => run(() => api(`/ticket_types/${type.id}`, { method: "DELETE" }))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}

        <form onSubmit={add} className="grid gap-3 rounded-2xl border-2 border-dashed p-4 sm:grid-cols-[1fr_120px_120px_auto] sm:items-end">
          <Field id="tt-name" label="Name">
            <Input id="tt-name" required placeholder="General admission" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </Field>
          <Field id="tt-price" label="Price">
            <Input id="tt-price" type="number" min={0} step="0.01" placeholder="0.00" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
          </Field>
          <Field id="tt-qty" label="Capacity">
            <Input id="tt-qty" type="number" min={1} required value={draft.quantity} onChange={(e) => setDraft({ ...draft, quantity: e.target.value })} />
          </Field>
          <Button type="submit" disabled={busy} className="h-11">
            <Plus /> Add
          </Button>
        </form>
        <ErrorAlert error={error} />
      </CardContent>
    </Card>
  )
}
