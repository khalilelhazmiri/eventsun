import type { ReactNode } from "react"
import { Navigate, useLocation } from "react-router-dom"
import { useAuth } from "@/context/auth"

export default function RequireAuth({ children, organizer = false }: { children: ReactNode; organizer?: boolean }) {
  const { user, isOrganizer } = useAuth()
  const location = useLocation()

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (organizer && !isOrganizer) return <Navigate to="/" replace />
  return <>{children}</>
}
