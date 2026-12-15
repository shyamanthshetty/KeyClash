import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { InviteeTestClient } from "@/components/challenge/InviteeTestClient";
import { getDb } from "@/lib/db";
import { attempts, challenges, invitees } from "@/lib/db/schema";

interface InviteeTestPageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ attemptId?: string }>;
}

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function InviteeTestContent({ params, searchParams }: InviteeTestPageProps) {
  const { token } = await params;
  const { attemptId } = await searchParams;

  if (!attemptId || !uuidRegex.test(attemptId)) {
    return (
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <h1 className="text-xl font-bold text-white">Missing Attempt</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Start an attempt from the challenge landing page first.
        </p>
        <Link
          href={`/c/${token}`}
          className="mt-5 inline-block rounded-lg bg-amber-400 px-5 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-300"
        >
          Back to Challenge
        </Link>
      </div>
    );
  }

  const db = getDb();
  const [row] = await db
    .select({
      attemptId: attempts.id,
      attemptStatus: attempts.status,
      displayName: invitees.displayName,
      attemptsUsed: invitees.attemptsUsed,
      maxAttempts: challenges.maxAttempts,
      title: challenges.title,
      seed: challenges.seed,
      mode: challenges.mode,
      amount: challenges.amount,
    })
    .from(attempts)
    .innerJoin(invitees, eq(attempts.inviteeId, invitees.id))
    .innerJoin(challenges, eq(attempts.challengeId, challenges.id))
    .where(and(eq(attempts.id, attemptId), eq(invitees.token, token)))
    .limit(1);

  if (!row || row.attemptStatus !== "started") {
    return (
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <h1 className="text-xl font-bold text-white">Attempt Unavailable</h1>
        <p className="mt-2 text-sm text-zinc-400">
          This attempt is invalid or has already been completed.
        </p>
        <Link
          href={`/c/${token}`}
          className="mt-5 inline-block rounded-lg bg-amber-400 px-5 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-300"
        >
          Back to Challenge
        </Link>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-zinc-400">
            {row.displayName} · Attempt {row.attemptsUsed} of {row.maxAttempts}
          </div>
          <h1 className="text-xl font-bold text-white">{row.title}</h1>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 font-mono text-xs text-zinc-300">
          {row.mode === "time" ? `${row.amount}s time` : `${row.amount} words`}
        </div>
      </header>

      <InviteeTestClient
        token={token}
        attemptId={row.attemptId}
        seed={row.seed}
        mode={row.mode}
        amount={row.amount}
      />
    </div>
  );
}

export default function InviteeTestPage({
  params,
  searchParams,
}: InviteeTestPageProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950 px-6 py-10 text-zinc-100 sm:px-12">
      <Suspense fallback={<div className="text-sm text-zinc-400">Loading test...</div>}>
        <InviteeTestContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
