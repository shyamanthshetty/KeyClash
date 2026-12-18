import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { InviteeTestClient } from "@/components/challenge/InviteeTestClient";
import { LoadingPanel } from "@/components/ui/LoadingPanel";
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
      <div className="w-full max-w-lg rounded border border-[#2E302C] bg-[#1E201D] p-8 text-center">
        <h1 className="font-display text-2xl text-[#F2F1ED]">MISSING ATTEMPT</h1>
        <p className="mt-2 text-sm text-[#91918E]">
          Start an attempt from the challenge briefing page first.
        </p>
        <Link
          href={`/c/${token}`}
          className="mt-5 inline-block rounded bg-[#FF5500] px-5 py-2 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase hover:bg-[#ff6a1f]"
        >
          BACK TO CHALLENGE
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
      <div className="w-full max-w-lg rounded border border-[#2E302C] bg-[#1E201D] p-8 text-center">
        <h1 className="font-display text-2xl text-[#F2F1ED]">ATTEMPT UNAVAILABLE</h1>
        <p className="mt-2 text-sm text-[#91918E]">
          This attempt is invalid or has already been completed.
        </p>
        <Link
          href={`/c/${token}`}
          className="mt-5 inline-block rounded bg-[#FF5500] px-5 py-2 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase hover:bg-[#ff6a1f]"
        >
          BACK TO CHALLENGE
        </Link>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-[1500px] flex-col gap-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E302C] pb-4">
        <div>
          <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
            {row.displayName} · ATTEMPT {String(row.attemptsUsed).padStart(2, "0")} /{" "}
            {String(row.maxAttempts).padStart(2, "0")}
          </div>
          <h1 className="mt-1 font-display text-2xl tracking-wide text-[#F2F1ED]">
            {row.title}
          </h1>
        </div>

        <div className="rounded border border-[#2E302C] bg-[#222420] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#F2F1ED] uppercase tabular-nums">
          {row.mode === "time" ? `${row.amount}S TIME` : `${row.amount} WORDS`}
        </div>
      </header>

      <InviteeTestClient
        token={token}
        attemptId={row.attemptId}
        seed={row.seed}
        mode={row.mode}
        amount={row.amount}
        attemptNumber={row.attemptsUsed}
        maxAttempts={row.maxAttempts}
      />
    </div>
  );
}

export default function InviteeTestPage({
  params,
  searchParams,
}: InviteeTestPageProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-start bg-[#191A18] px-6 pt-8 pb-10 text-[#F2F1ED] sm:pt-14 lg:pt-24 xl:pt-32">
      <Suspense fallback={<LoadingPanel label="LOADING RUN..." />}>
        <InviteeTestContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
