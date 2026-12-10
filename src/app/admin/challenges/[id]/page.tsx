import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdminOrRedirect } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { challenges } from "@/lib/db/schema";

interface ChallengeDetailProps {
  params: Promise<{ id: string }>;
}

function getChallengeStatusLabel(status: "active" | "closed", deadline: Date): string {
  if (status === "closed") return "Closed";
  return deadline.getTime() <= Date.now() ? "Expired" : "Active";
}

async function ChallengeDetailContent({ params }: ChallengeDetailProps) {
  await requireAdminOrRedirect();
  const { id } = await params;

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    notFound();
  }

  const db = getDb();
  const [challenge] = await db
    .select()
    .from(challenges)
    .where(eq(challenges.id, id))
    .limit(1);

  if (!challenge) {
    notFound();
  }

  const statusLabel = getChallengeStatusLabel(challenge.status, challenge.deadline);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <div>
        <Link
          href="/admin"
          className="text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200"
        >
          ← Back to Challenges
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">{challenge.title}</h1>
            <p className="mt-1 text-sm text-zinc-400">
              {challenge.mode === "time"
                ? `${challenge.amount} seconds`
                : `${challenge.amount} words`}{" "}
              · Max {challenge.maxAttempts} attempts · Status: {statusLabel}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Deadline</div>
          <div className="mt-1 text-sm font-medium text-zinc-100">
            {challenge.deadline.toLocaleString("en-US", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Deterministic Seed</div>
          <div className="mt-1 truncate font-mono text-xs text-amber-300">
            {challenge.seed}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Max Attempts</div>
          <div className="mt-1 font-mono text-sm font-semibold text-zinc-100">
            {challenge.maxAttempts}
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
        <h2 className="text-base font-semibold text-white">Invitees &amp; Results</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Invitee link generation, attempt tracking, and leaderboard controls will be
          enabled in Phases 4–5.
        </p>
      </section>
    </div>
  );
}

export default function ChallengeDetailPage({ params }: ChallengeDetailProps) {
  return (
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <Suspense fallback={<div className="p-10 text-sm text-zinc-400">Loading challenge...</div>}>
        <ChallengeDetailContent params={params} />
      </Suspense>
    </div>
  );
}
