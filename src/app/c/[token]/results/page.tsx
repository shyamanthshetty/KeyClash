import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { getDb } from "@/lib/db";
import { getInviteeByToken } from "@/lib/db/queries/invitee";
import { attempts } from "@/lib/db/schema";

interface ResultsPageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ attemptId?: string }>;
}

function canRetryChallenge(
  status: "active" | "closed",
  deadline: Date,
  attemptsRemaining: number
): boolean {
  return status === "active" && deadline.getTime() > Date.now() && attemptsRemaining > 0;
}

async function ResultsContent({ params, searchParams }: ResultsPageProps) {
  const { token } = await params;
  const { attemptId } = await searchParams;

  const invitee = await getInviteeByToken(token);
  if (!invitee) {
    return (
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <h1 className="text-xl font-bold text-white">Invalid Invite Link</h1>
        <p className="mt-2 text-sm text-zinc-400">
          This challenge link could not be found.
        </p>
      </div>
    );
  }

  const db = getDb();
  const attemptRows = await db
    .select({
      id: attempts.id,
      status: attempts.status,
      wpm: attempts.wpm,
      rawWpm: attempts.rawWpm,
      accuracy: attempts.accuracy,
      flagged: attempts.flagged,
      flagReasons: attempts.flagReasons,
      startedAt: attempts.startedAt,
      finishedAt: attempts.finishedAt,
    })
    .from(attempts)
    .where(eq(attempts.inviteeId, invitee.inviteeId))
    .orderBy(desc(attempts.startedAt));

  const completed = attemptRows.filter((a) => a.status === "completed");
  const currentRun =
    (attemptId ? completed.find((a) => a.id === attemptId) : undefined) ??
    completed[0] ??
    null;

  const bestUnflagged =
    completed
      .filter((a) => !a.flagged && a.wpm !== null)
      .sort((a, b) => {
        if ((b.wpm ?? 0) !== (a.wpm ?? 0)) return (b.wpm ?? 0) - (a.wpm ?? 0);
        if ((b.accuracy ?? 0) !== (a.accuracy ?? 0)) {
          return (b.accuracy ?? 0) - (a.accuracy ?? 0);
        }
        return (a.finishedAt?.getTime() ?? 0) - (b.finishedAt?.getTime() ?? 0);
      })[0] ?? null;

  const attemptsRemaining = Math.max(0, invitee.maxAttempts - invitee.attemptsUsed);
  const canRetry = canRetryChallenge(
    invitee.status,
    invitee.deadline,
    attemptsRemaining
  );

  return (
    <div className="flex w-full max-w-4xl flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <div className="text-xs uppercase tracking-wider text-zinc-400">
            {invitee.displayName} · {invitee.title}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">Your Results</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canRetry && (
            <Link
              href={`/c/${token}`}
              className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
            >
              Try Again ({attemptsRemaining} left)
            </Link>
          )}
          <Link
            href={`/c/${token}/leaderboard`}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
          >
            View Leaderboard
          </Link>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="text-xs uppercase tracking-wider text-zinc-400">
            Latest Run
          </div>
          {currentRun ? (
            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <div className="font-mono text-4xl font-bold text-amber-400">
                  {currentRun.wpm ?? 0}{" "}
                  <span className="text-base font-normal text-zinc-400">WPM</span>
                </div>
                <div className="mt-1 font-mono text-sm text-zinc-300">
                  {currentRun.accuracy ?? 0}% accuracy · {currentRun.rawWpm ?? 0} raw
                </div>
              </div>
              {currentRun.flagged ? (
                <span className="rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs text-red-300">
                  Flagged for review
                </span>
              ) : (
                <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300">
                  Verified
                </span>
              )}
            </div>
          ) : (
            <p className="mt-4 text-sm text-zinc-400">No completed runs yet.</p>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <div className="text-xs uppercase tracking-wider text-zinc-400">
            Best Eligible Run (Leaderboard)
          </div>
          {bestUnflagged ? (
            <div className="mt-4">
              <div className="font-mono text-4xl font-bold text-emerald-400">
                {bestUnflagged.wpm ?? 0}{" "}
                <span className="text-base font-normal text-zinc-400">WPM</span>
              </div>
              <div className="mt-1 font-mono text-sm text-zinc-300">
                {bestUnflagged.accuracy ?? 0}% accuracy · {attemptsRemaining} attempt
                {attemptsRemaining === 1 ? "" : "s"} left
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-zinc-400">
              No unflagged completed runs yet. ({attemptsRemaining} attempt
              {attemptsRemaining === 1 ? "" : "s"} left)
            </p>
          )}
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
        <div className="border-b border-zinc-800 px-6 py-4">
          <h2 className="text-base font-semibold text-white">
            Attempt History ({attemptRows.length} / {invitee.maxAttempts})
          </h2>
        </div>

        {attemptRows.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-zinc-400">
            You haven&apos;t started any attempts yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-6 py-3 font-medium">Started</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">WPM</th>
                  <th className="px-6 py-3 font-medium">Raw</th>
                  <th className="px-6 py-3 font-medium">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {attemptRows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-6 py-3.5 text-zinc-400">
                      {row.startedAt.toLocaleString("en-US", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="px-6 py-3.5">
                      {row.status !== "completed" ? (
                        <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400">
                          Incomplete
                        </span>
                      ) : row.flagged ? (
                        <span className="rounded bg-red-500/15 px-2 py-0.5 text-xs text-red-300">
                          Flagged
                        </span>
                      ) : (
                        <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">
                          Completed
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-semibold text-white">
                      {row.wpm ?? "—"}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-zinc-300">
                      {row.rawWpm ?? "—"}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-zinc-300">
                      {row.accuracy !== null ? `${row.accuracy}%` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function ResultsPage({ params, searchParams }: ResultsPageProps) {
  return (
    <div className="flex flex-1 flex-col items-center bg-zinc-950 px-6 py-12 text-zinc-100">
      <Suspense fallback={<div className="text-sm text-zinc-400">Loading results...</div>}>
        <ResultsContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
