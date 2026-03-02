# Multi-Tenant SaaS Platform

A production-grade, full-stack multi-tenant platform built with **React, Node.js, Express, Prisma, and PostgreSQL (NeonDB)**. This architecture is designed to serve multiple organizations from a single application and database instance, securely isolating their data and providing Role-Based Access Control (RBAC).

## Why is this useful for your company?

If you are building a B2B Software-as-a-Service (SaaS), you need a system where:
1. **Multiple Companies (Tenants)** can sign up and use your application.
2. **Data Isolation:** User A from "Acme Corp" must never see the data of "Globex Inc," even though they are stored in the same database table.
3. **Role-Based Access Control (RBAC):** Inside "Acme Corp," a `TenantAdmin` has full privileges, but a `User` has view-only access. There is also a platform-wide `SuperAdmin`.
4. **Subscription Management:** Tenants have different plans (Free, Pro, Enterprise) which enforce quotas (e.g., max users, API rate limits).
5. **Insights & Auditing:** The platform tracks all actions (Audit Logs) and aggregates usage metrics per tenant, providing beautiful analytics.

Building multi-tenancy from scratch is complex. This platform provides the complete foundational structure—authentication, authorization, caching, background jobs, and a sleek frontend—saving months of engineering time, so your company can focus immediately on building its core business features.

---

## Tech Stack

### Frontend
* **React (Vite):** Lightning-fast development environment.
* **Axios (Interceptors):** Handles JWT injection and transparent refresh token rotation in the background.
* **Routing:** Protected routes and Role guards (`react-router-dom`).
* **Design System:** Custom CSS tokens, glassmorphism, responsive data tables, dark mode by default.
* **Charts:** `recharts` for interactive Area and Bar charts displaying usage metrics.
* **State:** React Context for Auth and Session management.

### Backend
* **Node.js + Express:** API versioning (`/api/v1`), global error handler.
* **Prisma (v6) + NeonDB (PostgreSQL):** Robust relational ORM. Soft-delete implemented via `deletedAt`. All queries are scoped by `tenantId`.
* **Security:** Helmet, CORS, Input validation via **Zod**, Password hashing via **bcryptjs**.
* **Auth:** Stateless JWT access tokens + stateful, DB-backed, hashed Refresh tokens with 7-day rolling expiration.
* **Caching & Rate Limiting:** **Redis** sliding-window rate limiter (fails open), route caching with pattern-based invalidation.
* **Background Jobs:** **BullMQ** handles intensive tasks (e.g., daily usage aggregation, welcome emails) without blocking the API. Simulated via fallback if Redis < 5.0.
* **Logging:** **Winston** structured logging (JSON in production, colorful in dev) with injected request tracing IDs.

---

## Features included

* **Full Authentication Flow:** Register Tenant, Login, Session Resume, Logout.
* **User Management:** Invite new users (checks plan limits), Optimistic UI updates to activate/deactivate accounts, Role assignment.
* **Tenant Management:** SuperAdmins can view all workspaces, their subscriptions, and user counts.
* **Subscriptions Layout:** Warning states when quotas (API / Users) approach their limits.
* **Activity Logs (Audit):** Non-blocking Express middleware that records every single mutating request for compliance and debugging. Cursor-based pagination.
* **Usage Metrics:** Charted usage across the platform.

---

## Getting Started

### Prerequisites
* **Node.js** (v18 or higher)
* **PostgreSQL** database (We use [NeonDB](https://neon.tech/) for serverless scaling)
* **Redis** (Local, Memurai for Windows, Upstash, or Redis Cloud)

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment variables and configure them
cp .env.example .env
```

**Configure `.env`**:
Provide your `DATABASE_URL` (NeonDB connection string), your `REDIS_URL` (defaults to `redis://localhost:6379`), and your JWT Secrets (random strings).

**Database Push & Seed**:
```bash
npx prisma db push
node prisma/seed.js
```
*The seed script populates 5 tenants, system roles, over 10,000 simulated users across the workspaces, and 30 days of historical data for charts.*

**Start the Server**:
```bash
npm run dev
# Running on http://localhost:5000
```

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the Vite development server
npm run dev
# Running on http://localhost:5173
```

---

## Default Credentials

The `seed.js` script provisions these accounts for you. **All passwords are `Password123!`**:

* **Super Admin** (Platform Owner): `superadmin@platform.io`
* **Acme Corp Admin**: `admin@acme.com`
* **Globex Inc Admin**: `admin@globex.com`
* **Initech Admin**: `admin@initech.com`
* **Umbrella Ltd Admin**: `admin@umbrella.com`
* **Tyrell Corp Admin**: `admin@tyrell.com`

*Log into the frontend using these to experience the varying dashboards.*
