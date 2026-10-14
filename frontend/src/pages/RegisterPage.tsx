import { useState, type FormEvent } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { ErrorAlert, Field } from "@/components/common"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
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
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Create your account</CardTitle>
          <CardDescription>Join to book tickets — or host your own events.</CardDescription>
        </CardHeader>
        <form onSubmit={submit}>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account type">
              {[
                { value: false, title: "Attendee", text: "Discover & book" },
                { value: true, title: "Organizer", text: "Host & check in" },
              ].map((opt) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.organizer === opt.value}
                  key={opt.title}
                  onClick={() => setForm((f) => ({ ...f, organizer: opt.value }))}
                  className={cn(
                    "rounded-lg border p-3 text-left transition",
                    form.organizer === opt.value ? "border-primary ring-primary/30 ring-2" : "hover:bg-accent",
                  )}
                >
                  <div className="text-sm font-medium">{opt.title}</div>
                  <div className="text-muted-foreground text-xs">{opt.text}</div>
                </button>
              ))}
            </div>
            <Field id="fullName" label="Full name" error={fieldErrors.fullName}>
              <Input id="fullName" autoComplete="name" required value={form.fullName} onChange={set("fullName")} />
            </Field>
            <Field id="email" label="Email" error={fieldErrors.email}>
              <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
            </Field>
            <Field id="password" label="Password" error={fieldErrors.password} hint="At least 8 characters.">
              <Input id="password" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} />
            </Field>
            <ErrorAlert error={error} title="Couldn't create your account" />
          </CardContent>
          <CardFooter className="mt-6 flex-col gap-3">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Creating account…" : "Create account"}
            </Button>
            <p className="text-muted-foreground text-sm">
              Already have an account? <Link to="/login" className="text-foreground underline underline-offset-4">Sign in</Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
