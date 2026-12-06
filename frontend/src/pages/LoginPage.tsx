import { useState, type FormEvent } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { ErrorAlert, Field } from "@/components/common"
import { Button } from "@/components/ui/button"
import AuthShell from "@/components/layout/AuthShell"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/auth"
import { ApiError } from "@/lib/api"

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/"
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={from} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? new Error("Wrong email or password.") : err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see your tickets or manage your events.">
      <form onSubmit={submit} className="grid gap-4">
        <Field id="email" label="Email">
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </Field>
        <Field id="password" label="Password">
          <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </Field>
        <ErrorAlert error={error} title="Couldn't sign in" />
        <Button type="submit" variant="gradient" size="lg" className="mt-2 w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
        <div className="bg-muted/60 text-muted-foreground rounded-xl p-3 text-xs">
          <span className="text-foreground font-medium">Demo:</span> organizer@eventsun.test or attendee@eventsun.test · password123
        </div>
        <p className="text-muted-foreground text-center text-sm">
          New here?{" "}
          <Link to="/register" state={{ from }} className="text-primary font-medium underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
