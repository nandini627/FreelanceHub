# FreelanceHub

A full-stack freelance project, client, task, deliverable, and payment management dashboard built with Next.js App Router, TypeScript, Tailwind CSS, and MongoDB.

## Features

- **Authentication:** Email/password signup and login with `scrypt` password hashing, HMAC-SHA256 signed `httpOnly` session cookies, and route protection via Next.js `proxy.ts`.
- **Dashboard:** Live workspace statistics (total clients, projects, active/completed counts, total budget, payments received, per-project outstanding balances), recent projects, upcoming task deadlines, project status distribution, and real-time activity feed.
- **Clients Management:** Full CRUD for clients with search, status (`Active`/`Inactive`), linked project counts, safe deletion checks, and client detail pages with project history.
- **Projects Management:** Full CRUD for projects with client association, budget, start/deadline dates, status & priority tracking, search/filter, and dedicated project detail views.
- **Tasks & Milestones:** Create, edit, delete, and update status for tasks and milestones with overdue indicators and task-based project progress calculation.
- **Deliverables:** Track deliverable submissions, external file links, and approval statuses (`Pending`, `Submitted`, `Approved`, `Revision Required`).
- **Financial Tracking (INR / ₹):** Record project payments (`Cash`, `UPI`, `Bank Transfer`, `Card`, `Other` and `Advance`, `Milestone`, `Final`), monthly received totals, and per-project non-negative remaining balances.
- **Reports & Settings:** Live business analytics on `/reports` and persisted profile, billing/workspace preferences, password updates, and database health diagnostics on `/settings`.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript & React 19
- **Styling:** Tailwind CSS v4
- **Database:** MongoDB & Mongoose
- **Icons:** Lucide React

## Project Structure

```text
FreelanceHub/
├── public/                  # Static public assets
├── src/
│   ├── app/                 # Next.js App Router pages & API route handlers
│   │   ├── api/             # Backend REST route handlers (auth, clients, projects, tasks, deliverables, payments, dashboard, settings)
│   │   ├── clients/         # Clients list & client details pages
│   │   ├── deliverables/    # Deliverables management page
│   │   ├── login/           # Sign in page
│   │   ├── payments/        # Financial tracking & payment history page
│   │   ├── projects/        # Projects list & project details pages
│   │   ├── reports/         # Business reports & analytics page
│   │   ├── settings/        # Account, preferences, security & DB diagnostics page
│   │   ├── signup/          # Account registration page
│   │   ├── tasks/           # Tasks & milestones page
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── not-found.tsx
│   │   └── page.tsx         # Dashboard
│   ├── components/          # Reusable UI components
│   │   ├── common/          # AppShell, Sidebar, Header, BackButton, StatCard
│   │   ├── ProjectStatus.tsx
│   │   ├── ProjectTable.tsx
│   │   ├── RecentActivity.tsx
│   │   └── UpcomingDeadlines.tsx
│   ├── lib/                 # MongoDB connection, password hashing, session tokens, cookies, API error handler
│   ├── models/              # Mongoose schemas (User, Settings, Client, Project, Task, Deliverable, Payment)
│   ├── types/               # Shared TypeScript interfaces (auth, dashboard)
│   └── proxy.ts             # Next.js 16 request proxy for route & API authentication
├── .env.example             # Environment variable template
└── package.json
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

Required variables:

- `MONGODB_URI` — Your MongoDB Atlas or local MongoDB connection string.
- `AUTH_SECRET` — A random secret string for signing session cookies.

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account on `/signup`, and start managing your workspace.

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Create production build
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npx tsc --noEmit` — Run TypeScript type check
