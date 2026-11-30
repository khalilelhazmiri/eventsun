# ☀️ Eventsun

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

**Eventsun** is a full-stack event ticketing platform with QR-code check-in.
Organizers publish events and ticket types, attendees book tickets and carry them as QR codes, and door staff scan them from a phone.

Built with **Symfony 7.4 + API Platform 4** on the back end and **React 19 + TypeScript + Tailwind/shadcn** on the front end, running in Docker.

---

## ✨ Features

**Attendees**
- Browse and search upcoming and past events
- Book up to 10 tickets per order (free or paid; payment is simulated)
- "My tickets" wallet with one QR code per ticket and live status (valid / used)

**Organizers**
- Create, edit and delete events (deletion is blocked once tickets are sold)
- Manage ticket types: price, capacity, sold and remaining counts
- Dashboard with tickets sold, check-ins, attendance rate and revenue
- Attendee list with search
- **Camera QR scanner** with a manual-entry fallback and colour-coded results (valid · already used · wrong event · invalid)

**Under the hood**
- Stateless JWT auth (LexikJWTAuthenticationBundle) with role-based access (`ROLE_ORGANIZER`)
- Ownership rules enforced in API Platform `security` expressions: organizers can only touch their own events
- **No overselling:** booking locks the ticket-type row (`PESSIMISTIC_WRITE`) inside a transaction
- **No double entry:** check-in is a single conditional `UPDATE … WHERE status = 'valid'`, so two devices scanning the same QR at once can't both admit it
- Prices stored as integer cents; dates stored in UTC and localized in the browser
- OpenAPI docs at `/api/docs`
- Functional test suite and GitHub Actions CI

## 📸 Screenshots

<!-- Add your own: docs/screenshots/events.png, ticket.png, dashboard.png, scanner.png -->

| Events | My tickets | Organizer dashboard | Scanner |
| --- | --- | --- | --- |
| _add screenshot_ | _add screenshot_ | _add screenshot_ | _add screenshot_ |

---

## 🧱 Architecture

```
Browser ──► Nginx :80 ──┬──► /api/*  ──► PHP-FPM (Symfony + API Platform) ──► MySQL 8
                        └──► /*      ──► Vite dev server (React SPA)
```

| Layer | Stack |
| --- | --- |
| API | Symfony 7.4, API Platform 4, Doctrine ORM 3, LexikJWT |
| SPA | React 19, React Router 7, TypeScript, Tailwind CSS 4, shadcn/ui, `qrcode.react`, `@yudiel/react-qr-scanner` |
| Data | MySQL 8 (SQLite in tests) |
| Infra | Docker Compose, Nginx, GitHub Actions |

### Domain model

```
User ──< Event ──< TicketType ──< Ticket >── User (holder)
 (organizer)        price, capacity,   code (QR), status,
                    sold counter       purchasedAt, checkedInAt
```

### API overview

| Method | Endpoint | Who |
| --- | --- | --- |
| `POST` | `/api/register`, `/api/login` | public |
| `GET` | `/api/me`, `/api/me/tickets` | signed in |
| `GET` | `/api/events` (filters: `title`, `slug`, `startDate`, `endDate`, `order`) | public |
| `POST/PATCH/DELETE` | `/api/events/{id}` | owner organizer |
| `POST/PATCH/DELETE` | `/api/ticket_types/{id}` | owner organizer |
| `POST` | `/api/ticket_types/{id}/book` | signed in |
| `GET` | `/api/organizer/events` | organizer |
| `GET` | `/api/organizer/events/{id}/attendees` | owner organizer |
| `POST` | `/api/organizer/events/{id}/check-in` | owner organizer |

Full interactive docs: **http://localhost/api/docs**

---

## 🚀 Getting started (Docker)

Requirements: Docker Desktop.

```bash
git clone https://github.com/<your-username>/Eventsun.git
cd Eventsun
docker compose up -d --build
```

On first start the API container installs Composer dependencies, generates JWT keys, runs migrations and loads demo data. Give it a minute, then open:

| Service | URL |
| --- | --- |
| App | http://localhost |
| API docs | http://localhost/api/docs |

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Organizer | `organizer@eventsun.test` | `password123` |
| Attendee | `attendee@eventsun.test` | `password123` |

Set `LOAD_FIXTURES=0` to start with an empty database.

> **Trying the scanner on a phone:** browsers only allow camera access on `https://` or `localhost`. Open the app on your laptop at `http://localhost`, or expose it with a tunnel (e.g. `cloudflared`, `ngrok`) to scan from your phone. Manual code entry works everywhere.

## 💻 Running without Docker

```bash
# API (PHP 8.2+, MySQL running locally)
cd backend
composer install
echo 'DATABASE_URL="mysql://user:pass@127.0.0.1:3306/eventsun?serverVersion=8.0"' > .env.local
php bin/console lexik:jwt:generate-keypair
php bin/console doctrine:database:create
php bin/console doctrine:migrations:migrate -n
php bin/console doctrine:fixtures:load -n
symfony serve --port=8000        # or: php -S 127.0.0.1:8000 -t public

# SPA (Node 20.19+)
cd frontend
npm install
npm run dev                      # proxies /api to http://127.0.0.1:8000
```

## 🧪 Tests

```bash
cd backend && php bin/phpunit         # functional tests against SQLite
cd frontend && npm run lint && npm run build
```

The backend suite covers registration and login, organizer permissions and ownership, validation, capacity limits, double check-in, wrong-event tickets and dashboard totals.

## 🗺️ Possible next steps

- Real payments (Stripe Checkout + webhooks) instead of simulated booking
- Email the tickets as PDF / Apple Wallet passes
- Event cover images and categories
- Offline-capable scanner (PWA) that syncs check-ins when back online
