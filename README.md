# KeyClash

A deterministic, invite-only typing challenge platform built with Next.js (App Router), PostgreSQL (Neon), Drizzle ORM, Auth.js, and Tailwind CSS.

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL (Neon) + Drizzle ORM (`@neondatabase/serverless`)
- **Authentication**: Auth.js v5 (Credentials)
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

3. **Run the development server**

   ```bash
   npm run dev
   ```

4. **Verify health endpoint**

   Visit `http://localhost:3000/api/health` to confirm the app and Neon database connection.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Create a production build
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit tests
- `npm run db:generate` — Generate Drizzle migrations
- `npm run db:migrate` — Apply Drizzle migrations
