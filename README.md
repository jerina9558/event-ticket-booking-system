# EventPulse — Event Ticket Booking System

A full-stack, production-grade Event Ticket Booking System built for the **Incubyte TDD Kata Assessment** using **React, TypeScript, Tailwind CSS, Node.js, Express, Prisma ORM, and MySQL**.

---

## 1. Project Overview

**EventPulse** enables users to discover upcoming live events, search and filter by multiple criteria, book tickets with real-time transactional seat locking, view booking history, and cancel eligible reservations. Administrators manage events, ticket pricing, seat capacity additions, and monitor platform-wide booking metrics through a protected Admin Console.

---

## 2. Problem Statement

Event ticketing platforms frequently suffer from race conditions (overselling limited seats), floating-point pricing inaccuracies, broken booking histories when events are removed, and weak role separation between attendees and administrators. EventPulse addresses these challenges through strict backend business rules, relational database constraints, atomic MySQL transactions, and test-driven development.

---

## 3. Main Objectives

- Enforce **strict Test-Driven Development (RED → GREEN → REFACTOR)** across backend and frontend modules.
- Guarantee **zero overselling** under concurrent booking requests using InnoDB row-level locks (`SELECT ... FOR UPDATE`) and atomic conditional updates inside Prisma transactions.
- Preserve **historical booking pricing** (`ticketPriceAtBooking`, `totalPrice`) using exact decimal arithmetic (`decimal.js` + MySQL `DECIMAL(10, 2)`).
- Enforce **role-based access control (RBAC)** separating `USER` and `ADMIN` capabilities.
- Deliver a responsive, accessible, modern React SPA backed by a persistent MySQL database.

---

## 4. Features

### Attendee (`USER`) Features
- Secure registration and login with bcrypt password hashing and JWT authentication.
- Browse upcoming events with sorting (`eventDate`, `ticketPrice`, `name`, `availableSeats`) and pagination.
- Combined multi-criteria search & filtering (keyword, venue, category, date range, price range in INR `₹`).
- Real-time seat availability badges and disabled booking controls for sold-out or already-started events.
- Interactive booking flow with quantity validation, live total price preview in Indian Rupees (`₹`), and instant confirmation summary.
- Personal **My Bookings** view with eligible cancellation (owner-only, before event start, single-use cancellation) that atomically restores seats.

### Administrator (`ADMIN`) Features
- Protected Admin Console with live KPI overview (total events, upcoming events, total/confirmed/cancelled bookings, seat capacity).
- Create new events with unique `eventCode` enforcement.
- Edit event details, pricing, and capacity safely.
- Add additional seats (`totalSeats` & `availableSeats` incremented atomically).
- Safely delete events (hard-delete when unbooked; soft-archive via `deletedAt` when bookings exist so historical booking records remain intact).

---

## 5. Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Axios, Lucide React
- **Backend:** Node.js, Express.js, TypeScript, JWT (`jsonwebtoken`), `bcrypt`, Zod, `decimal.js`, Helmet, CORS
- **Database:** MySQL 8.0, Prisma ORM (`@prisma/client` & `prisma`)
- **Testing & Quality:** Vitest, Supertest, React Testing Library, jsdom, ESLint, Prettier

---

## 6. System Architecture

```text
React SPA (Vite + Tailwind + AuthContext)
        │  HTTPS / JSON + Bearer JWT (Axios)
        ▼
Express REST API (/api/auth, /api/events, /api/bookings, /api/admin)
        │  Zod Request Validation + Auth/Admin Middleware
        ▼
Service Layer (Business Rules, Decimal Math, Transactions, Error Mapping)
        │  Prisma Client + InnoDB Row Locks (FOR UPDATE)
        ▼
MySQL 8.0 Relational Database (users, events, bookings)
```

---

## 7. Project Folder Structure

```text
event-ticket-booking-system/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # MySQL models, relations, indexes
│   │   └── seed.ts                # Environment-driven Admin seeder
│   ├── src/
│   │   ├── config/                # env validation & Prisma singleton
│   │   ├── controllers/           # HTTP request/response handlers
│   │   ├── middleware/            # JWT auth, requireAdmin, centralized errorHandler
│   │   ├── routes/                # Express route definitions
│   │   ├── services/              # Transactional business logic
│   │   ├── tests/                 # Unit & Supertest MySQL integration tests
│   │   ├── types/                 # Express Request augmentation
│   │   ├── utils/                 # Errors, asyncHandler, booking rules
│   │   ├── validators/            # Zod schemas
│   │   ├── app.ts                 # Express app factory
│   │   └── server.ts              # Server bootstrap & graceful shutdown
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/            # Navbar, Footer, EventCard, Modals, ProtectedRoute
│   │   ├── context/               # AuthContext, ToastContext
│   │   ├── layouts/               # MainLayout
│   │   ├── pages/                 # Landing, Login, Register, Events, Details, Confirmation, Bookings, Admin
│   │   ├── services/              # Axios client & API modules
│   │   ├── tests/                 # Vitest + React Testing Library integration tests
│   │   ├── types/                 # Shared TypeScript interfaces
│   │   └── utils/                 # Currency, date, image helpers
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── prompts/                       # Complete original AI conversation history
├── screenshots/                   # Application screenshots
├── test-reports/                  # Automated test execution & coverage reports
├── .gitignore
├── .prettierrc
├── package.json
└── README.md
```

---

## 8. Database Schema & Relationships

Defined in [schema.prisma](backend/prisma/schema.prisma):

- **Users (`users`)**: `id`, `name`, `email` (`UNIQUE`), `passwordHash`, `role` (`USER | ADMIN`), `createdAt`, `updatedAt`.
- **Events (`events`)**: `id`, `eventCode` (`UNIQUE`), `name`, `description`, `venue`, `category`, `eventDate` (indexed), `ticketPrice` (`DECIMAL(10,2)`, indexed), `totalSeats`, `availableSeats`, `imageUrl`, `deletedAt`, `createdAt`, `updatedAt`.
- **Bookings (`bookings`)**: `id`, `userId` (FK → `users.id`), `eventId` (FK → `events.id`), `tickets`, `totalPrice` (`DECIMAL(10,2)`), `ticketPriceAtBooking` (`DECIMAL(10,2)`), `bookingDate`, `status` (`CONFIRMED | CANCELLED`), `createdAt`, `updatedAt`.

Relationships:
- One `User` → Many `Booking`s (`onDelete: Restrict`)
- One `Event` → Many `Booking`s (`onDelete: Restrict`)

---

## 9. API Documentation

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/events` | Public | List upcoming events (pagination & sorting) |
| `GET` | `/api/events/search` | Public | Search/filter by name, venue, category, date range, price range |
| `GET` | `/api/events/:id` | Public | Fetch single event details |
| `POST` | `/api/events` | Admin | Create a new event (`eventCode` unique) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Safely delete/archive event without corrupting bookings |
| `POST` | `/api/events/:id/add-seats` | Admin | Increase `totalSeats` and `availableSeats` |
| `POST` | `/api/events/:id/book` | User/Admin | Book tickets transactionally (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | User/Admin | List logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel eligible booking & restore seats |
| `GET` | `/api/admin/stats` | Admin | Dashboard overview statistics |
| `GET` | `/api/admin/events` | Admin | List all active events including past events |

---

## 10. Authentication & Authorization

- Passwords are hashed using `bcrypt` (10 salt rounds) and never stored or returned in API responses.
- Registration always forces `role = 'USER'` regardless of request payload.
- Login issues a signed JWT (`{ userId, email, role }`) verified by `authenticate` middleware (`Authorization: Bearer <token>`).
- Admin routes enforce `requireAdmin` middleware returning `403 Forbidden` for non-admin accounts.

---

## 11. Business Rules

1. **Unique Event Code:** Rejected with `409 Conflict` on create or update without altering existing records.
2. **Valid Ticket Quantity:** Must be an integer `>= 1` and `<= availableSeats`. Zero, negative, decimal, missing, or excess quantities are rejected without modifying seats.
3. **No Past Events:** Events whose `eventDate <= now` cannot be booked (full timestamp comparison).
4. **Historical Price Integrity:** `ticketPriceAtBooking` and `totalPrice` are stored in **INR (`₹`)** at booking time using `decimal.js` (`DECIMAL(10, 2)`) and never change if event prices are updated later.
5. **Cancellation Policy:** Owner-only, allowed only before event start, single cancellation only (`409` on second attempt), restores `availableSeats` atomically.
6. **Concurrency Safety:** `SELECT ... FOR UPDATE` row locking + conditional seat decrement inside a MySQL transaction prevents overselling.
7. **Seat Addition:** Positive whole numbers only; increments both `totalSeats` and `availableSeats` without affecting existing bookings.
8. **Data Integrity:** Non-negative seat invariants and preserved booking history on event deletion.

---

## 12. Installation Requirements

- **Node.js:** v20+ (tested on v22.18.0)
- **npm:** v10+
- **MySQL Server:** 8.0+

---

## 13. MySQL Database Setup

Create separate development and test databases in MySQL:

```sql
CREATE DATABASE IF NOT EXISTS event_ticket_booking;
CREATE DATABASE IF NOT EXISTS event_ticket_booking_test;
```

---

## 14. Environment Variable Configuration

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`, then configure your local credentials:

```env
# backend/.env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
DATABASE_URL="mysql://<MYSQL_USER>:<MYSQL_PASSWORD>@localhost:3306/event_ticket_booking"
TEST_DATABASE_URL="mysql://<MYSQL_USER>:<MYSQL_PASSWORD>@localhost:3306/event_ticket_booking_test"
JWT_SECRET="<STRONG_RANDOM_SECRET>"
JWT_EXPIRES_IN="1d"
ADMIN_NAME="System Administrator"
ADMIN_EMAIL="admin@eventpulse.local"
ADMIN_PASSWORD="<STRONG_ADMIN_PASSWORD>"
```

---

## 15. Database Migration & Admin Seed Instructions

```bash
# Install dependencies
npm install
npm --prefix backend install
npm --prefix frontend install

# Generate Prisma Client & run migrations
npm run prisma:generate
npm run prisma:migrate

# Seed admin user (reads ADMIN_* from backend/.env)
npm run seed:admin
```

---

## 16. Running the Application

```bash
# Terminal 1 — Start Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Start Frontend SPA (http://localhost:5173)
npm run dev:frontend
```

---

## 17. Running Tests & Generating Reports

```bash
# Backend unit + MySQL integration + concurrency tests
npm run test:backend
npm --prefix backend run test:coverage

# Frontend integration tests
npm run test:frontend
npm --prefix frontend run test:coverage

# Lint & Typecheck
npm run lint
```

### Verified Test Results (2026-12-11)

- **Backend (`vitest run --coverage` against `event_ticket_booking_test`):** **49/49 passed** across 6 test files (0 failed, 0 skipped) — **88.54%** statement/line coverage, **96.77%** function coverage, **81.52%** branch coverage.
- **Frontend (`vitest run --coverage` with React Testing Library):** **7/7 passed** (0 failed, 0 skipped) — **74.77%** statement/line coverage.
- Full breakdown available in [test-reports/test-report.md](test-reports/test-report.md).

---

## 18. Screenshots

All screenshots below were captured from the live React + Express + MySQL 8.0 application:

| Screen | Screenshot |
| :--- | :--- |
| Landing Page | ![Landing Page](screenshots/01-landing-page.png) |
| Registration Page | ![Registration Page](screenshots/02-registration-page.png) |
| Login Page | ![Login Page](screenshots/03-login-page.png) |
| User Event Dashboard | ![User Event Dashboard](screenshots/04-user-event-dashboard.png) |
| Event Search & Filters | ![Event Search and Filters](screenshots/05-event-search-filters.png) |
| Event Details & Booking | ![Event Details](screenshots/06-event-details.png) |
| Booking Confirmation | ![Booking Confirmation](screenshots/07-booking-confirmation.png) |
| My Bookings | ![My Bookings](screenshots/08-my-bookings.png) |
| Cancellation Result | ![Cancellation Result](screenshots/09-cancellation-result.png) |
| Admin Dashboard | ![Admin Dashboard](screenshots/10-admin-dashboard.png) |
| Admin Event Creation | ![Admin Event Creation](screenshots/11-admin-event-creation.png) |
| Admin Event Editing | ![Admin Event Editing](screenshots/12-admin-event-editing.png) |
| Admin Seat Addition | ![Admin Seat Addition](screenshots/13-admin-seat-addition.png) |

---

## 19. Git Workflow

Fresh Git repository initialized for this assessment with meaningful commit messages and AI co-authorship trailers.

---

## 20. Known Limitations

- Payment gateway integration (e.g., Stripe checkout) is outside the scope of this assessment; bookings confirm directly upon transactional seat reservation.
- Email notifications are represented via instant in-app confirmation and toast feedback rather than an external SMTP relay.

---

# My AI Usage

### AI Tools Used
- **Google Antigravity** (primary full-stack engineering assistant in workspace)
- **ChatGPT** *(document here if used alongside Antigravity)*

### How AI Assisted
- **Architecture & Database Design:** Helped structure the layered Express + Prisma + MySQL monorepo, relational foreign keys, indexes, and safe soft-archive strategy for events with existing bookings.
- **Implementation:** Generated initial TypeScript scaffolding, Zod validators, transactional booking/cancellation services with InnoDB `FOR UPDATE` locking, React pages, Tailwind styling, and Axios interceptors.
- **Testing & Debugging:** Authored unit tests, Supertest integration tests, and React Testing Library tests following TDD, and diagnosed TypeScript `@types` resolution and HTML5 form validation interactions.
- **Documentation:** Assisted in structuring API tables, setup instructions, and project documentation.

### What I Personally Reviewed, Tested, Changed, and Understood
- Reviewed the database schema, business rules (especially concurrency row locking, decimal pricing, historical price preservation, and cancellation ownership), and environment/credential configurations.
- Verified test executions, UI flows, and Git commit history before submission.

### Honest Reflection
AI accelerated boilerplate scaffolding, test case enumeration, and UI polish while allowing me to focus on verifying business invariants, database integrity, edge-case behavior, and end-to-end correctness.
