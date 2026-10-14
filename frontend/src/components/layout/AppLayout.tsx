import { Link, NavLink, Outlet, useNavigate } from "react-router-dom"
import { LayoutDashboard, LogOut, Sun, Ticket } from "lucide-react"
import { useAuth } from "@/context/auth"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
  )

export default function AppLayout() {
  const { user, isOrganizer, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-svh flex-col">
      <header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
          <Link to="/" className="mr-4 flex items-center gap-2 text-lg font-semibold tracking-tight">
            <span className="bg-primary text-primary-foreground grid size-8 place-items-center rounded-lg">
              <Sun className="size-5" />
            </span>
            Eventsun
          </Link>
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navClass}>
              Events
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
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <>
                <span className="text-muted-foreground hidden text-sm md:inline">{user.fullName}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Sign out"
                  onClick={() => {
                    logout()
                    navigate("/")
                  }}
                >
                  <LogOut />
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link to="/register">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="text-muted-foreground border-t py-6 text-center text-sm">
        Eventsun · Symfony + API Platform + React
      </footer>
    </div>
  )
}
