export type Role = "ROLE_USER" | "ROLE_ORGANIZER" | "ROLE_ADMIN"

export interface AuthUser {
  id: number
  email: string
  fullName: string
  roles: Role[]
  exp: number
}

export interface TicketType {
  "@id"?: string
  id: number
  name: string
  priceCents: number
  quantity: number
  sold: number
  remaining: number
}

export interface EventItem {
  "@id"?: string
  id: number
  title: string
  description: string
  startDate: string
  endDate: string
  location: string
  slug: string
  organizerId: number
  organizerName: string
  past: boolean
  ticketTypes: TicketType[]
}

export type TicketStatus = "valid" | "checked_in"

export interface Ticket {
  id: number
  code: string
  status: TicketStatus
  purchasedAt: string
  checkedInAt: string | null
  holder: { name: string; email: string }
  ticketType: { id: number; name: string; priceCents: number }
  event: {
    id: number
    title: string
    slug: string
    location: string
    startDate: string
    endDate: string
  }
}

export interface EventStats {
  sold: number
  checkedIn: number
  revenueCents: number
}

export interface OrganizerEvent extends EventStats {
  id: number
  title: string
  slug: string
  location: string
  startDate: string
  endDate: string
  past: boolean
  capacity: number
}

export interface Collection<T> {
  items: T[]
  total: number
}
