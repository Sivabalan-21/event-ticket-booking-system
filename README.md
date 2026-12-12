# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)** with a clear **Red → Green → Refactor** commit history, clean layered architecture, atomic transactional seat management, and a modern responsive React + Tailwind CSS single-page application.

---

## Key Features

- **JWT Authentication & Role-Based Access Control (RBAC)**:
  - Secure user registration and login (`bcryptjs` password hashing, signed JWT Bearer tokens).
  - Public registration strictly enforces the `USER` role (preventing privilege escalation).
  - `ADMIN`-only protection on event creation, updates, deletion, and seat inventory additions.
- **Events Management & Multi-Criteria Search**:
  - Chronologically sorted upcoming events listing (past events are excluded by default).
  - Multi-filter search supporting partial case-insensitive matching on `name` and `venue`, `category` filtering, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
  - Unique `eventCode` enforcement on creation and updates.
- **Transactional Ticket Booking & Cancellation**:
  - Atomic Prisma/SQLite database transactions (`updateMany` write-first conditional seat decrement) preventing race-condition overselling.
  - Strict validation: whole-number ticket counts (`>= 1` and `<= seatsAvailable`), rejection of past/started events, and price snapshot stored as `totalPrice` at booking time.
  - Owner-only booking cancellation prior to event start time, atomically restoring seats and rejecting double cancellations.
- **Responsive React + Tailwind SPA (`StagePass`)**:
  - Auth view with Login / Create Account tabs and quick-fill buttons for seeded demo accounts.
  - Upcoming Events dashboard with live search/filters and disabled `Sold Out` / `Event Started` booking states.
  - Interactive Booking Modal with `-`/`+` stepper, quantity input, and real-time total price calculation.
  - My Bookings page with summary metrics (`Active Bookings`, `Confirmed Tickets`, `Total Confirmed Spend`), status badges, and conditional `Cancel Booking` controls.
  - Admin Console (visible only to `ADMIN` users) to create, edit, delete, and add seats to events.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend API** | Node.js, TypeScript, Express, Prisma ORM |
| **Database** | SQLite (file-backed relational DB via `prisma/dev.db` and `prisma/test.db`) |
| **Auth & Security** | JWT (`jsonwebtoken`), Password Hashing (`bcryptjs`), CORS |
| **Frontend SPA** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons |
| **Testing & Coverage** | Vitest, Supertest, React Testing Library, `@vitest/coverage-v8` |

---

## Project Architecture

```text
event-ticket-booking-system/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # User, Event, and Booking relational models
│   │   ├── migrations/          # Prisma SQL migrations
│   │   └── seed.ts              # Idempotent seed script (Admin, User, 6 events)
│   ├── src/
│   │   ├── config/              # Env configuration & Prisma client
│   │   ├── controllers/         # Thin HTTP handlers delegating to services
│   │   ├── middleware/          # JWT auth, requireAdmin RBAC, errorHandler
│   │   ├── repositories/        # Data access & atomic Prisma transactions
│   │   ├── routes/              # Express route definitions
│   │   ├── services/            # Business rules & orchestration
│   │   ├── utils/               # AppError hierarchy & shared validation helpers
│   │   ├── app.ts               # Express app factory (testable without listening)
│   │   └── server.ts            # HTTP server entrypoint & graceful shutdown
│   └── tests/                   # Supertest integration tests (auth, events, bookings, edge cases)
├── frontend/
│   ├── src/
│   │   ├── api/                 # Typed REST API client
│   │   ├── components/          # AuthView, Navbar, EventFilters, EventCard, BookingModal, MyBookingsView, AdminPanelView
│   │   ├── tests/               # React Testing Library component & flow tests
│   │   ├── types/               # Shared TypeScript domain interfaces
│   │   └── utils/               # Formatting & badge style helpers
├── docs/
│   ├── screenshots/             # Screenshots of the running application
│   └── test-report.md           # Full test & coverage execution report
└── prompts/                     # Raw, unedited AI session transcript(s)
```

---

## Local Setup & Running Instructions

### Prerequisites

- **Node.js** v20+ (tested on Node v24.14.1) and **npm**

### 1. Backend Setup

```bash
cd backend
npm install
```

Create your `.env` file from the template (or adjust values as needed):

```bash
cp .env.example .env
```

Default `.env` values:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="event-ticket-booking-local-dev-secret-2026"
JWT_EXPIRES_IN="24h"
PORT=4000
CORS_ORIGIN="http://localhost:5173"
```

Run database migrations and seed demo data:

```bash
npx prisma migrate dev
npm run prisma:seed
```

Start the backend API server (runs at `http://localhost:4000`):

```bash
npm run dev
```

### 2. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:4000`.

### Seeded Demo Accounts

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@eventbook.com` | `Admin@123` |
| **Standard User** | `alex@eventbook.com` | `User@123` |

---

## REST API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user (`USER` role) and receive a JWT
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/auth/me` — Retrieve authenticated user profile *(Protected)*

### Events *(All Protected)*
- `GET /api/events` — List all upcoming events sorted chronologically (`?includePast=true` for Admins)
- `GET /api/events/search` — Filter events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
- `POST /api/events` — Create a new event with unique `eventCode` *(Admin only)*
- `PUT /api/events/:id` — Update event details *(Admin only)*
- `DELETE /api/events/:id` — Delete an event *(Admin only)*

### Bookings & Inventory *(All Protected)*
- `POST /api/events/:id/book` — Book `{ "tickets": number }` for an upcoming event
- `POST /api/events/:id/add-seats` — Add `{ "seats": number }` to an event *(Admin only)*
- `GET /api/bookings/me` — List all bookings belonging to the logged-in user
- `POST /api/bookings/:id/cancel` — Cancel an active booking owned by the user before event start

---

## Application Screenshots

### Sign In & Registration
![Login Screen](docs/screenshots/login.png)

### Upcoming Events Dashboard & Search Filters
![Upcoming Events Dashboard](docs/screenshots/events-dashboard.png)

### Ticket Booking Modal (Live Total Calculation)
![Booking Modal](docs/screenshots/booking-modal.png)

### My Bookings & Cancellation
![My Bookings](docs/screenshots/my-bookings.png)

### Admin Inventory & Event Management Console
![Admin Console](docs/screenshots/admin-console.png)

---

## Test Report

All **41 automated tests** across **8 test suites** pass cleanly:
- **Backend**: `32/32` integration & edge-case tests passing (**96.15%** statement/line coverage, **100%** function coverage) against a real file-backed SQLite test database (`prisma/test.db`).
- **Frontend**: `9/9` React Testing Library component & flow tests passing (**95.58%** component coverage).

Run tests yourself:

```bash
# Backend tests + coverage
cd backend
npm run test:coverage

# Frontend tests + coverage
cd frontend
npm run test:coverage
```

See the full detailed breakdown in [docs/test-report.md](docs/test-report.md).

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Used as an AI pair-programming assistant inside the IDE throughout architecture design, strict Test-Driven Development (TDD), implementation, debugging, and live browser QA verification.

### How AI Was Used
1. **Architecture & Schema Modeling**: Collaborated with Antigravity to design the layered `repositories → services → controllers → routes` backend structure, Prisma relational schema (`User`, `Event`, `Booking`), and custom `AppError` hierarchy following SOLID principles.
2. **Test-Driven Development (Red → Green → Refactor)**:
   - Prompted Antigravity to write failing Supertest integration tests (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) and React Testing Library component tests before writing implementation code, verifying every Red failure and Green pass across separate Git commits.
   - Collaborated on designing a concurrent booking race-condition test (`Promise.all`) to verify seats cannot be oversold under simultaneous requests.
3. **Implementation & Refactoring**:
   - Generated backend services, Prisma transactions (using write-first conditional `updateMany` operations inside `$transaction` to avoid SQLite deferred read-to-write lock contention), and React + Tailwind CSS components.
   - Refactored duplicated validation checks across services into a unified `src/utils/validation.ts` module and added edge-case tests to bring backend coverage to 96.15%.
4. **Live Browser Verification & Visual QA**:
   - Used Antigravity's browser testing workflow to exercise the live full-stack application (`localhost:5173` + `localhost:4000`), inspect real rendered screenshots, and catch UI polish defects (such as `BookingModal` input clearing behavior, Admin table horizontal clipping, navbar wrapping on Admin screens, and duplicate `+` icon text) before fixing and re-verifying them.

### Reflection on AI Impact
Using an AI assistant significantly accelerated boilerplate creation (Prisma config, Express wiring, Tailwind layout styling, and repetitive test scaffolding) while freeing focus for core engineering invariants—such as preventing privilege escalation during registration, snapshotting `totalPrice` at booking time, preserving atomic seat counts on failure or concurrent writes, and guaranteeing owner-only cancellation before event start. The biggest lesson was that AI-generated UI and database logic still require rigorous verification: running tests first in strict Red-Green-Refactor cycles caught input-state glitches early, and inspecting live screenshots revealed layout wrapping issues that unit tests alone did not surface.
