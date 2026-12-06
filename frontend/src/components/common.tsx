import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { AlertCircleIcon, ArrowLeft, Loader2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="text-primary mb-2 text-xs font-semibold tracking-[0.18em] uppercase">{eyebrow}</div>}
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        {description && <p className="text-muted-foreground mt-2 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="text-muted-foreground hover:text-foreground group mb-5 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
    >
      <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
      {children}
    </Link>
  )
}

export function ErrorAlert({ error, title = "Something went wrong" }: { error: unknown; title?: string }) {
  if (!error) return null
  return (
    <Alert variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{error instanceof Error ? error.message : String(error)}</AlertDescription>
    </Alert>
  )
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="text-muted-foreground flex items-center justify-center gap-2 py-24 text-sm">
      <Loader2 className="text-primary size-5 animate-spin" /> {label}
    </div>
  )
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="bg-card/50 relative flex flex-col items-center overflow-hidden rounded-3xl border border-dashed px-6 py-20 text-center">
      <div className="bg-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(circle_at_center,black,transparent_70%)] opacity-60" />
      <div className="from-primary/15 to-brand-2/15 text-primary relative mb-5 grid size-14 place-items-center rounded-2xl bg-gradient-to-br [&>svg]:size-7">
        {icon}
      </div>
      <h3 className="relative text-lg font-semibold">{title}</h3>
      {children && <div className="text-muted-foreground relative mt-1 max-w-sm text-sm">{children}</div>}
    </div>
  )
}

export function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <p className="text-destructive text-sm">{error}</p> : hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  )
}

/** Two-or-more option pill switch (e.g. Upcoming / Past). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: ReactNode }[]
  className?: string
}) {
  return (
    <div role="tablist" className={cn("bg-muted inline-flex rounded-full p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-medium transition-all",
            value === o.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
