import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { api, tokenStore } from "@/lib/api"
import type { AuthUser } from "@/lib/types"

interface RegisterInput {
  email: string
  password: string
  fullName: string
  organizer: boolean
}

interface AuthContextValue {
  user: AuthUser | null
  isOrganizer: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  register: (input: RegisterInput) => Promise<AuthUser>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function decode(token: string | null): AuthUser | null {
  if (!token) return null
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    const payload = JSON.parse(decodeURIComponent(escape(atob(part))))
    if (!payload.exp || payload.exp * 1000 < Date.now()) return null
    return {
      id: payload.id,
      email: payload.username,
      fullName: payload.fullName ?? payload.username,
      roles: payload.roles ?? [],
      exp: payload.exp,
    }
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => decode(tokenStore.get()))

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  useEffect(() => {
    window.addEventListener("auth:expired", logout)
    return () => window.removeEventListener("auth:expired", logout)
  }, [logout])

  // Drop the session as soon as the token expires.
  useEffect(() => {
    if (!user) return
    const timeout = window.setTimeout(logout, Math.max(0, user.exp * 1000 - Date.now()))
    return () => window.clearTimeout(timeout)
  }, [user, logout])

  const login = useCallback(async (email: string, password: string) => {
    const { token } = await api<{ token: string }>("/login", { method: "POST", body: { email, password } })
    tokenStore.set(token)
    const next = decode(token)!
    setUser(next)
    return next
  }, [])

  const register = useCallback(
    async (input: RegisterInput) => {
      await api("/register", { method: "POST", body: { ...input } })
      return login(input.email, input.password)
    },
    [login],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isOrganizer: !!user?.roles.some((r) => r === "ROLE_ORGANIZER" || r === "ROLE_ADMIN"),
      login,
      register,
      logout,
    }),
    [user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}
