import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950 px-6 py-16 text-zinc-100">
      <main className="flex w-full max-w-2xl flex-col items-start gap-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 sm:p-12">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400 font-mono text-lg font-bold text-zinc-950">
            K
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-white">KeyClash</h1>
        </div>

        <p className="text-base leading-relaxed text-zinc-400">
          Invite-only, deterministic typing challenges with attempt limits and live
          leaderboards. Open your personal challenge link to begin, or sign in as an
          administrator to manage challenges.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/api/health"
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
          >
            Check Health &amp; DB
          </Link>
        </div>
      </main>
    </div>
  );
}
