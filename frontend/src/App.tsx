import type { ReactNode } from "react"
import { Link, Route, Routes } from "react-router-dom"
import { Compass } from "lucide-react"
import AppLayout from "@/components/layout/AppLayout"
import RequireAuth from "@/components/layout/RequireAuth"
import { EmptyState } from "@/components/common"
import EventsPage from "@/pages/EventsPage"
import EventDetailPage from "@/pages/EventDetailPage"
import LoginPage from "@/pages/LoginPage"
import RegisterPage from "@/pages/RegisterPage"
import MyTicketsPage from "@/pages/MyTicketsPage"
import DashboardPage from "@/pages/organizer/DashboardPage"
import EventFormPage from "@/pages/organizer/EventFormPage"
import AttendeesPage from "@/pages/organizer/AttendeesPage"
import ScannerPage from "@/pages/organizer/ScannerPage"

const organizer = (page: ReactNode) => <RequireAuth organizer>{page}</RequireAuth>

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<EventsPage />} />
        <Route path="events/:slug" element={<EventDetailPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route
          path="tickets"
          element={
            <RequireAuth>
              <MyTicketsPage />
            </RequireAuth>
          }
        />
        <Route path="organizer" element={organizer(<DashboardPage />)} />
        <Route path="organizer/events/new" element={organizer(<EventFormPage key="new" />)} />
        <Route path="organizer/events/:id/edit" element={organizer(<EventFormPage />)} />
        <Route path="organizer/events/:id/attendees" element={organizer(<AttendeesPage />)} />
        <Route path="organizer/events/:id/scan" element={organizer(<ScannerPage />)} />
        <Route
          path="*"
          element={
            <EmptyState icon={<Compass />} title="Page not found">
              <Link to="/" className="underline">
                Back to events
              </Link>
            </EmptyState>
          }
        />
      </Route>
    </Routes>
  )
}
