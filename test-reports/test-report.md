# Automated Test Execution & Coverage Report

**Project:** EventPulse — Event Ticket Booking System  
**Execution Date:** 2026-12-11  
**Database Engine:** MySQL Community Server 8.0.43 (`event_ticket_booking_test` isolated test DB)  
**Test Frameworks:** Vitest v2.1.9, Supertest v7.0.0, React Testing Library v16, V8 Coverage

---

## Executive Summary

| Suite | Test Files | Total Tests | Passed | Failed | Skipped | Statement / Line Coverage | Branch Coverage | Function Coverage |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Backend (Unit + MySQL Integration + Concurrency)** | 6 | 49 | 49 | 0 | 0 | 88.54% | 81.52% | 96.77% |
| **Frontend (React Integration)** | 1 | 7 | 7 | 0 | 0 | 74.80% | 65.26% | 43.39% |
| **Combined Total** | **7** | **56** | **56** | **0** | **0** | — | — | — |

---

## Backend Test Breakdown (`49/49 Passed`)

### 1. Domain Unit Tests (`10/10 Passed`)
- `src/tests/unit/pricingAndRules.test.ts` (7 tests)
  - Exact `decimal.js` total price arithmetic (`19.99 * 3 = 59.97`, `0.10 * 3 = 0.30`, `33.33 * 3 = 99.99`)
  - Timestamp boundary checks for event start time (`past`, `exactNow`, `future`)
  - Cancellation eligibility checks (non-owner rejection, already-cancelled rejection, past-event rejection)
  - Zod schema validation for ticket quantities, seat additions, registration, and event creation
- `src/tests/unit/authMiddleware.test.ts` (3 tests)
  - Missing Authorization header (`401`), expired JWT (`TokenExpiredError`), valid JWT + `requireAdmin` (`403` vs pass-through)

### 2. Authentication & Authorization (`12/12 Passed`)
- `src/tests/auth.test.ts`
  - Registration with bcrypt password hashing and forced `USER` role
  - Privilege escalation prevention (`role: "ADMIN"` ignored on registration)
  - Duplicate email (`409`), invalid email (`400`), weak password (`400`)
  - Login success (`200`), wrong password (`401`), non-existent email (`401`)
  - Protected routes without token (`401`), invalid token (`401`), expired token (`401`), non-admin accessing admin endpoints (`403`)

### 3. Event Management & Search (`12/12 Passed`)
- `src/tests/events.test.ts`
  - Admin event creation (`201`), duplicate `eventCode` (`409` without altering original), non-admin rejection (`403`), invalid payload (`400`)
  - Event updates (`200`), duplicate `eventCode` on update (`409`), malformed ID (`400`), non-existent ID (`404`)
  - Safe deletion (hard delete without bookings; soft-archive via `deletedAt` with existing bookings so booking history remains intact)
  - Upcoming events filtering, pagination, sorting, search by name/venue, category/date-range/price-range/combined filters

### 4. Ticket Booking, Concurrency & Cancellation (`11/11 Passed`)
- `src/tests/bookings.test.ts`
  - Single & multiple ticket booking with exact decimal calculation and seat reduction
  - Historical `ticketPriceAtBooking` preservation after subsequent admin price updates
  - Validation rejection (`0`, `-2`, `1.5`, missing, over-capacity) with unchanged seat counts
  - Sold-out (`409`) and past-event (`400`) booking rejection
  - **Concurrency Test 1:** 2 simultaneous requests for 2 tickets each on 3 remaining seats → 1 succeeds (`201`), 1 fails (`409`), `availableSeats === 1`
  - **Concurrency Test 2:** 4 simultaneous requests for 2 tickets each on 5 remaining seats → 2 succeed (`201`), 2 fail (`409`), `availableSeats === 1`, DB confirmed bookings sum to 4 tickets
  - User-scoped `GET /api/bookings/me`
  - Owner cancellation before event start (`200`), seat restoration, double-cancellation rejection (`409`), **concurrent double-cancellation race** (1 succeeds `200`, 1 fails `409`, seats restored exactly once), non-owner rejection (`403`), post-start cancellation rejection (`400`)

### 5. Admin Seat Addition & Stats (`4/4 Passed`)
- `src/tests/admin.test.ts`
  - Admin `POST /api/events/:id/add-seats` increments both `totalSeats` and `availableSeats`
  - Rejects invalid quantities (`0`, `-10`, `5.5`, missing) and non-admin requests (`403`)
  - `GET /api/admin/stats` returns overview KPIs and forbids non-admin access (`403`)

---

## Frontend Test Breakdown (`7/7 Passed`)

- `src/tests/app.test.tsx` (7 tests)
  - Registration password-mismatch validation and API submission
  - Login validation & API error banner display
  - Event dashboard loading & search filter invocation
  - `EventCard` INR (`₹`) display and disabled states for sold-out and already-started events
  - `EventDetailsPage` INR (`₹`) total price calculation, over-capacity validation, and booking confirmation navigation
  - `MyBookingsPage` INR (`₹`) display and cancellation via `ConfirmModal`
  - `ProtectedRoute` admin role enforcement (redirects `USER`, renders Admin Console for `ADMIN`)

---

## End-to-End & Quality Checks

- **Backend `tsc --noEmit`:** Passed (0 errors)
- **Backend ESLint:** Passed (0 errors, 0 warnings)
- **Frontend `tsc -b && vite build`:** Passed (production bundle built)
- **Frontend ESLint:** Passed (0 errors, 0 warnings)
- **Live E2E Browser Verification (Microsoft Edge + MySQL 8.0):** Verified full Admin & User flows, MySQL persistence across backend server restart, mobile responsiveness (`390px` viewport, 0 horizontal overflow), and **0 browser console/page/HTTP errors**.
- **Known Limitations:** Frontend test suite mocks service modules (`authService`, `eventService`, `bookingService`) at the unit/integration boundary; full live API integration was verified separately via live Edge E2E automation against MySQL 8.0.
