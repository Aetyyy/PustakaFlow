# PustakaFlow

**Language:** English | [Bahasa Indonesia](./README.id.md)

A digital library management system built with **Next.js 15** (App Router), **Rust (Axum + SQLx)**, and **PostgreSQL (Supabase)**.

## Features

- **Public Catalog**: Search by title, author, or ISBN, filter by category and live availability, and browse detailed book pages.
- **Role-Based Access Control**:
  - **Guest**: Public access to Home, Catalog, About, and Contact.
  - **Member**: Borrow requests (up to 3 concurrent books), +7 day online renewals, cancellation of pending requests, and waitlist notifications.
  - **Librarian (Admin)**: Loan and renewal approvals, return confirmations with automatic stock restoration, book CRUD, late fee settings, user management (including user deletion with stock restoration), and activity logs.
- **Security & Demo Mode**:
  - Passwords hashed with **Argon2id** (with automatic transparent rehash from legacy SHA-256 on login).
  - Signed bearer tokens with `AUTH_SECRET`, `require_auth`, and `require_admin` guards on sensitive endpoints (`/api/users`, `/api/loans`, `/api/activity-logs`, mutations).
  - Built-in **read-only demo accounts** (`admin@pustakaflow.id` and `anggota@pustakaflow.id`) enforced in both UI and backend, with masked emails and prototype preview data for logs and loans.
  - Safe, localized (`ID` / `EN`) error responses that never leak raw SQL or database constraint details.
- **Bilingual & Theme Support**: Full Indonesian/English toggle and Light/Dark mode.

## Project Structure

```text
.
├── backend/                  # Rust Axum API + SQLx PostgreSQL
│   ├── src/
│   ├── tests/smoke.ps1       # Automated API smoke test script
│   └── Cargo.toml
├── frontend/                 # Next.js 15 App Router + Tailwind CSS 4
│   ├── public/images/
│   ├── src/
│   ├── vercel.json           # Vercel config (Singapore region: sin1)
│   └── package.json
├── prisma/
│   └── migration_parts/      # SQL migrations (app_settings, waitlist)
└── DEPLOYMENT.md             # Production deployment guide
```

## Quick Start (Local)

### 1. Database (Supabase / PostgreSQL)
Run the SQL migration in `prisma/migration_parts/10_settings_and_waitlist.sql`. (The backend also ensures these tables exist idempotently on startup.)

### 2. Backend (Rust)
Copy `backend/.env.example` to `backend/.env` and set:
```env
DATABASE_URL=postgresql://...
PORT=4000
FRONTEND_ORIGIN="http://localhost:3000"
AUTH_SECRET=<random-secret-min-32-chars>
```
Run the API:
```powershell
cd backend
cargo run
```

### 3. Frontend (Next.js)
Create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```
Install and start:
```powershell
cd frontend
bun install
bun run dev
```

## Demo Accounts (Read-Only)

| Role | Email | Password |
|---|---|---|
| Admin (Demo) | `admin@pustakaflow.id` | `Admin123!` |
| Member (Demo) | `anggota@pustakaflow.id` | `Anggota123!` |

## Smoke Testing

```powershell
.\backend\tests\smoke.ps1 -BaseUrl "http://localhost:4000"
```

## Deployment

Frontend is preconfigured for **Vercel Singapore (`sin1`)** in `frontend/vercel.json`. See [DEPLOYMENT.md](./DEPLOYMENT.md) for full deployment steps.
