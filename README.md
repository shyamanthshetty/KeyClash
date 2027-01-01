# KeyClash

A deterministic, invite-only competitive typing challenge platform built with Next.js (App Router), PostgreSQL (Neon), Drizzle ORM, Auth.js, and Tailwind CSS.

## Features

- **Deterministic Seeded Challenges**: Every challenge generates identical word sequences per attempt ordinal across all contestants (`Mulberry32` PRNG), keeping attempts fair and reproducible.
- **Server-Side Scoring & Anti-Cheat**: Replays raw keystroke timestamps on the server to compute WPM, raw WPM, accuracy, and per-letter error counts while flagging inhuman speeds, robotic timing, or duration mismatches.
- **Contestant Accounts & Telemetry**: Self-service `/signup` with instant B-tree indexed `@username` availability checks, OAuth-ready schema, and a `/dashboard` tracking lifetime WPM, accuracy, assigned challenges, missed keys, and full run history.
- **Practice Calibration Arena**: Open `/practice` mode (`15s`, `30s`, `60s`, `10w`, `25w`) with gliding cursor, live error telemetry, and automatic run persistence for signed-in users.
- **Admin Challenge Management**: Role-protected `/admin` console to create challenges, tag registered contestants or generate guest invite links, monitor live leaderboards, and review flagged attempts.

## Screenshots

### Landing Page
![KeyClash Landing Page](docs/screenshots/landing.png)

### Practice Arena
![KeyClash Practice Arena](docs/screenshots/practice.png)

### Contestant Dashboard & Telemetry
![KeyClash Contestant Dashboard](docs/screenshots/dashboard.png)

### Challenge Invite Lobby
![KeyClash Challenge Invite Lobby](docs/screenshots/challenge.png)

### Challenge Leaderboard
![KeyClash Challenge Leaderboard](docs/screenshots/leaderboard.png)

### Admin Console
![KeyClash Admin Console](docs/screenshots/admin.png)

### Admin Challenge & Invitee Tagging
![KeyClash Admin Challenge Detail](docs/screenshots/admin-challenge.png)

### Contestant Sign Up & Sign In
![KeyClash Sign Up](docs/screenshots/signup.png)
![KeyClash Sign In](docs/screenshots/login.png)

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript, Cache Components)
- **Styling**: Tailwind CSS + GSAP
- **Database**: PostgreSQL (Neon HTTP & Serverless WebSocket) + Drizzle ORM
- **Authentication**: Auth.js v5 (Credentials + OAuth-ready `oauth_accounts`)
- **Testing**: Vitest
- **Deployment**: Vercel + GitHub Actions CI

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.local.example` to `.env.local` and fill in your Neon `DATABASE_URL` and `AUTH_SECRET`:

   ```bash
   cp .env.local.example .env.local
   ```

3. **Apply database migrations**

   ```bash
   npm run db:migrate
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Verify health endpoint**

   Visit `http://localhost:3000/api/health` to confirm the app and Neon database connection.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Create a production build
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit tests
- `npm run db:generate` — Generate Drizzle migrations
- `npm run db:migrate` — Apply Drizzle migrations
