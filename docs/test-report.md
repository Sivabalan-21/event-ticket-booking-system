# Test Report — Event Ticket Booking System

Executed after all implementation and UI polish refactors using **Vitest** (`v3.2.7`) with `@vitest/coverage-v8`.

## Summary

| Suite | Test Files | Tests Passed | Statements / Lines | Functions | Branches |
|---|---:|---:|---:|---:|---:|
| **Backend API (`backend/`)** | 4 / 4 | **32 / 32** | **96.15%** | **100.00%** | 89.25% |
| **Frontend SPA (`frontend/`)** | 4 / 4 | **9 / 9** | 88.39% (95.58% components) | 71.95% | 87.42% |
| **Total** | **8 / 8** | **41 / 41** | — | — | — |

---

## Backend Integration & Unit Test Output

Command: `npm run test:coverage` (executed in `backend/` against file-backed SQLite database `prisma/test.db`)

```text
 ✓ tests/bookings.test.ts (8 tests)
   ✓ Bookings & Seat Management API > POST /api/events/:id/book > books tickets, stores totalPrice at booking time, and decrements seatsAvailable
   ✓ Bookings & Seat Management API > POST /api/events/:id/book > rejects invalid ticket counts (0, negative, fractional, non-numeric, or exceeding seats) without changing seats
   ✓ Bookings & Seat Management API > POST /api/events/:id/book > rejects booking a past event and returns 404 for unknown event IDs
   ✓ Bookings & Seat Management API > POST /api/events/:id/book > prevents overselling seats when concurrent booking requests race for limited seats
   ✓ Bookings & Seat Management API > POST /api/events/:id/add-seats (Admin only) > allows admin to add seats and forbids non-admin users
   ✓ Bookings & Seat Management API > GET /api/bookings/me & POST /api/bookings/:id/cancel > returns only the logged-in user bookings
   ✓ Bookings & Seat Management API > GET /api/bookings/me & POST /api/bookings/:id/cancel > allows the booking owner to cancel before event starts, restores seats, and rejects double cancellation
   ✓ Bookings & Seat Management API > GET /api/bookings/me & POST /api/bookings/:id/cancel > forbids another user (even admin) from cancelling someone else booking and rejects cancelling past events
 ✓ tests/events.test.ts (10 tests)
   ✓ Events API > Authentication & Authorization > rejects unauthenticated requests to all event endpoints with 401
   ✓ Events API > Authentication & Authorization > forbids non-admin users from creating, updating, or deleting events (403)
   ✓ Events API > POST /api/events (Admin only) > creates a new event with all required fields
   ✓ Events API > POST /api/events (Admin only) > rejects duplicate eventCode with 409 Conflict
   ✓ Events API > POST /api/events (Admin only) > rejects invalid event payload (negative price, fractional seats, invalid date)
   ✓ Events API > GET /api/events & GET /api/events/search > lists only upcoming events sorted chronologically and excludes past events
   ✓ Events API > GET /api/events & GET /api/events/search > searches events by name, venue, category, date range, and price range
   ✓ Events API > GET /api/events & GET /api/events/search > rejects malformed search query parameters with 400
   ✓ Events API > PUT /api/events/:id & DELETE /api/events/:id (Admin only) > updates an event while preserving or validating unique eventCode
   ✓ Events API > PUT /api/events/:id & DELETE /api/events/:id (Admin only) > deletes an existing event and returns 404 for unknown event IDs
 ✓ tests/auth.test.ts (9 tests)
   ✓ Authentication API > POST /api/auth/register (4 tests)
   ✓ Authentication API > POST /api/auth/login (3 tests)
   ✓ Authentication API > JWT Protected Route (GET /api/auth/me) (2 tests)
 ✓ tests/edgeCases.test.ts (5 tests)
   ✓ API Edge Cases & Error Handling > responds with 200 ok on /api/health
   ✓ API Edge Cases & Error Handling > rejects malformed JSON request bodies with 400 Bad Request
   ✓ API Edge Cases & Error Handling > allows admin to list past events via includePast=true while ignoring it for non-admins
   ✓ API Edge Cases & Error Handling > supports updating venue, category, dateTime, and seatsAvailable and rejects invalid updates
   ✓ API Edge Cases & Error Handling > rejects unauthenticated booking requests and returns empty array for user with no bookings

 Test Files  4 passed (4)
      Tests  32 passed (32)
```

### Backend Coverage Breakdown

| File / Directory | % Stmts | % Branch | % Funcs | % Lines |
|---|---:|---:|---:|---:|
| **All files** | **96.15** | **89.25** | **100.00** | **96.15** |
| `src/app.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/routes/*` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/services/bookingService.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/services/eventService.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/services/authService.ts` | 97.29 | 94.44 | 100.00 | 97.29 |
| `src/repositories/*` | 97.52 | 90.38 | 100.00 | 97.52 |
| `src/controllers/*` | 94.54 | 80.55 | 100.00 | 94.54 |
| `src/utils/errors.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/utils/validation.ts` | 90.19 | 88.88 | 100.00 | 90.19 |
| `src/middleware/*` | 83.63 | 84.21 | 100.00 | 83.63 |

---

## Frontend Component & Flow Test Output

Command: `npm run test:coverage` (executed in `frontend/` using Vitest + React Testing Library + jsdom)

```text
 ✓ src/tests/myBookings.test.tsx (1 test)
   ✓ My Bookings Page > lists bookings and shows Cancel button only for cancellable confirmed bookings
 ✓ src/tests/auth.test.tsx (2 tests)
   ✓ Authentication Flow > switches between login and register forms and registers a new user
   ✓ Authentication Flow > displays an error message when login fails
 ✓ src/tests/eventsDashboard.test.tsx (3 tests)
   ✓ Events Dashboard & Booking Flow > displays events and disables Book button for sold-out or already started events
   ✓ Events Dashboard & Booking Flow > opens booking modal, lets user choose ticket count, and submits booking
   ✓ Events Dashboard & Booking Flow > searches and filters events by name, category, and price range
 ✓ src/tests/adminPanel.test.tsx (3 tests)
   ✓ Admin Management Console > hides Admin Console navigation from standard USER accounts
   ✓ Admin Management Console > allows ADMIN users to create an event and add seats
   ✓ Admin Management Console > allows ADMIN users to edit and delete an event

 Test Files  4 passed (4)
      Tests  9 passed (9)
```

### Frontend Coverage Breakdown

| File / Directory | % Stmts | % Branch | % Funcs | % Lines |
|---|---:|---:|---:|---:|
| **All files** | **88.39** | **87.42** | **71.95** | **88.39** |
| `src/components/*` | 95.58 | 87.73 | 68.42 | 95.58 |
| `src/App.tsx` | 91.49 | 86.44 | 68.75 | 91.49 |
| `src/utils/formatters.ts` | 97.36 | 85.71 | 100.00 | 97.36 |

---

## Live End-to-End Browser Verification

Both servers (`http://localhost:4000` API and `http://localhost:5173` Vite SPA) were verified end-to-end in a live headless browser session with zero console errors and zero HTTP `>= 400` network errors across registration/login, upcoming events display, category search & reset, ticket booking with dynamic total price, booking cancellation with seat restoration, and Admin Console seat allocation.
