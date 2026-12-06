import { useEffect } from "react"
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom"
import { Compass, LayoutDashboard, LogOut, Moon, Sun, SunMedium, Ticket } from "lucide-react"
import { useAuth } from "@/context/auth"
import { useTheme } from "@/context/theme"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
    isActive ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted",
  )

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("group flex items-center gap-2 font-display text-lg font-bold tracking-tight", className)}>
      <span className="from-primary to-brand-2 grid size-8 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md shadow-primary/30 transition-transform group-hover:rotate-45">
        <SunMedium className="size-5" />
      </span>
      Eventsun
    </Link>
  )
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("")
}

export default function AppLayout() {
  const { user, isOrganizer, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="relative flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 px-3 pt-3">
        <div className="glass mx-auto flex h-14 max-w-6xl items-center gap-2 rounded-full pr-2 pl-4 shadow-lg shadow-black/[0.03]">
          <Logo className="mr-3" />
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navClass}>
              <Compass className="size-4 sm:hidden" />
              <span className="hidden sm:inline">Explore</span>
            </NavLink>
            {user && (
              <NavLink to="/tickets" className={navClass}>
                <Ticket className="size-4" /> <span className="hidden sm:inline">My tickets</span>
              </NavLink>
            )}
            {isOrganizer && (
              <NavLink to="/organizer" className={navClass}>
                <LayoutDashboard className="size-4" /> <span className="hidden sm:inline">Dashboard</span>
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <Button variant="ghost" size="icon" className="rounded-full" aria-label="Toggle dark mode" onClick={toggle}>
              {theme === "dark" ? <Sun /> : <Moon />}
            </Button>
            {user ? (
              <div className="flex items-center gap-1.5">
                <div
                  className="from-primary/20 to-brand-2/20 text-foreground hidden size-9 place-items-center rounded-full bg-gradient-to-br text-xs font-semibold ring-1 ring-border md:grid"
                  title={user.fullName}
                >
                  {initials(user.fullName)}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Sign out"
                  title="Sign out"
                  onClick={() => {
                    logout()
                    navigate("/")
                  }}
                >
                  <LogOut />
                </Button>
              </div>
            ) : (
              <>
                <Button variant="ghost" className="hidden rounded-full sm:inline-flex" asChild>
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button className="rounded-full" asChild>
                  <Link to="/register">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-16">
        <Outlet />
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center">
          <div>
            <Logo />
            <p className="text-muted-foreground mt-2 max-w-xs text-sm">
              Tickets in seconds, QR codes in your pocket, doors that open with a scan.
            </p>
          </div>
          <div className="text-muted-foreground flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link to="/" className="hover:text-foreground">Explore events</Link>
            <Link to="/register" className="hover:text-foreground">Host an event</Link>
            <a href="/api/docs" className="hover:text-foreground">API docs</a>
          </div>
        </div>
        <div className="text-muted-foreground mx-auto max-w-6xl px-4 pb-8 text-xs">
          © {new Date().getFullYear()} Eventsun · Built with Symfony, API Platform &amp; React
        </div>
      </footer>
    </div>
  )
}
