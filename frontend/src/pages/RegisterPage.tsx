import { useState, type FormEvent } from "react"
import { CheckCircle2, Megaphone, Ticket } from "lucide-react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { ErrorAlert, Field } from "@/components/common"
import { Button } from "@/components/ui/button"
import AuthShell from "@/components/layout/AuthShell"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/auth"
import { ApiError } from "@/lib/api"
import { cn } from "@/lib/utils"

export default function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [form, setForm] = useState({ fullName: "", email: "", password: "", organizer: false })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={from ?? "/"} replace />

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setFieldErrors({})
    try {
      const me = await register(form)
      navigate(from ?? (me.roles.includes("ROLE_ORGANIZER") ? "/organizer" : "/"), { replace: true })
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setFieldErrors(err.fieldErrors)
      else setError(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="Join to book tickets — or host your own events.">
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
          {[
            { value: false, title: "Attendee", text: "Discover & book", icon: <Ticket /> },
            { value: true, title: "Organizer", text: "Host & check in", icon: <Megaphone /> },
          ].map((opt) => {
            const active = form.organizer === opt.value
            return (
              <button
                type="button"
                role="radio"
                aria-checked={active}
                key={opt.title}
                onClick={() => setForm((f) => ({ ...f, organizer: opt.value }))}
                className={cn(
                  "relative rounded-2xl border p-4 text-left transition-all",
                  active ? "border-primary bg-primary/5 ring-primary/20 ring-4" : "hover:border-foreground/20 hover:bg-muted/50",
                )}
              >
                <div
                  className={cn(
                    "mb-3 grid size-9 place-items-center rounded-xl transition-colors [&>svg]:size-4",
                    active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {opt.icon}
                </div>
                <div className="text-sm font-semibold">{opt.title}</div>
                <div className="text-muted-foreground text-xs">{opt.text}</div>
                {active && <CheckCircle2 className="text-primary absolute top-3 right-3 size-4" />}
              </button>
            )
          })}
        </div>
        <Field id="fullName" label="Full name" error={fieldErrors.fullName}>
          <Input id="fullName" autoComplete="name" required value={form.fullName} onChange={set("fullName")} placeholder="Amina El Idrissi" />
        </Field>
        <Field id="email" label="Email" error={fieldErrors.email}>
          <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} placeholder="you@example.com" />
        </Field>
        <Field id="password" label="Password" error={fieldErrors.password} hint="At least 8 characters.">
          <Input id="password" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} placeholder="••••••••" />
        </Field>
        <ErrorAlert error={error} title="Couldn't create your account" />
        <Button type="submit" variant="gradient" size="lg" className="mt-2 w-full" disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-muted-foreground text-center text-sm">
          Already have an account?{" "}
          <Link to="/login" className="text-primary font-medium underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
