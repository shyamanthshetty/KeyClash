import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { ContestantHeader } from "@/components/challenge/ContestantHeader";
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
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-lg rounded border border-[#2E302C] bg-[#1E201D] p-8 text-center">
          <h1 className="font-display text-2xl text-[#F2F1ED]">INVALID INVITE LINK</h1>
          <p className="mt-2 text-sm text-[#91918E]">
            This challenge link could not be found.
          </p>
        </div>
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
  const formatLabel =
    invitee.mode === "time" ? `${invitee.amount}S` : `${invitee.amount} WORDS`;

  return (
    <>
      <ContestantHeader
        token={token}
        title={invitee.title}
        displayName={invitee.displayName}
        format={formatLabel}
        activeTab="results"
      />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E302C] pb-6">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              {invitee.displayName} · {formatLabel}
            </div>
            <h1 className="mt-1 font-display text-3xl tracking-wide text-[#F2F1ED]">
              RUN TELEMETRY
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canRetry && (
              <Link
                href={`/c/${token}`}
                className="rounded bg-[#FF5500] px-4 py-2 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#ff6a1f]"
              >
                RETRY ATTEMPT ({attemptsRemaining} LEFT)
              </Link>
            )}
            <Link
              href={`/c/${token}/leaderboard`}
              className="rounded border border-[#2E302C] bg-[#222420] px-4 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500]"
            >
              VIEW LEADERBOARD
            </Link>
          </div>
        </header>

        <div className="grid border border-[#2E302C] bg-[#1E201D] sm:grid-cols-2">
          <section className="border-b border-[#2E302C] p-6 sm:border-r sm:border-b-0">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              LATEST RUN
            </div>
            {currentRun ? (
              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-5xl font-bold text-[#FF5500] tabular-nums">
                    {currentRun.wpm ?? 0}{" "}
                    <span className="text-sm font-normal text-[#91918E]">WPM</span>
                  </div>
                  <div className="mt-1.5 font-mono text-sm text-[#F2F1ED] tabular-nums">
                    {currentRun.accuracy ?? 0}% ACC · {currentRun.rawWpm ?? 0} RAW
                  </div>
                </div>
                {currentRun.flagged ? (
                  <span className="rounded border border-[#FF3B30]/40 bg-[#FF3B30]/10 px-2.5 py-1 font-mono text-[11px] text-[#FF3B30] uppercase">
                    FLAGGED FOR REVIEW
                  </span>
                ) : (
                  <span className="rounded border border-[#2EE59D]/40 bg-[#2EE59D]/10 px-2.5 py-1 font-mono text-[11px] text-[#2EE59D] uppercase">
                    VERIFIED
                  </span>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#91918E]">No completed runs yet.</p>
            )}
          </section>

          <section className="p-6">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              BEST ELIGIBLE RUN (LEADERBOARD)
            </div>
            {bestUnflagged ? (
              <div className="mt-4">
                <div className="font-mono text-5xl font-bold text-[#2EE59D] tabular-nums">
                  {bestUnflagged.wpm ?? 0}{" "}
                  <span className="text-sm font-normal text-[#91918E]">WPM</span>
                </div>
                <div className="mt-1.5 font-mono text-sm text-[#F2F1ED] tabular-nums">
                  {bestUnflagged.accuracy ?? 0}% ACC · {attemptsRemaining} ATTEMPT
                  {attemptsRemaining === 1 ? "" : "S"} LEFT
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#91918E]">
                No unflagged completed runs yet. ({attemptsRemaining} left)
              </p>
            )}
          </section>
        </div>

        <section className="overflow-hidden border border-[#2E302C] bg-[#1E201D]">
          <div className="border-b border-[#2E302C] px-6 py-4">
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
              ATTEMPT HISTORY ({attemptRows.length} / {invitee.maxAttempts})
            </h2>
          </div>

          {attemptRows.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-[#91918E]">
              You haven&apos;t started any attempts yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#2E302C] bg-[#222420] font-mono text-[11px] tracking-[0.1em] text-[#91918E] uppercase">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Started</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold">WPM</th>
                    <th className="px-6 py-3 font-semibold">Raw</th>
                    <th className="px-6 py-3 font-semibold">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E302C]">
                  {attemptRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#222420]">
                      <td className="px-6 py-3.5 font-mono text-xs text-[#91918E] tabular-nums">
                        {row.startedAt.toLocaleString("en-US", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-[11px] uppercase">
                        {row.status !== "completed" ? (
                          <span className="rounded border border-[#2E302C] bg-[#222420] px-2 py-0.5 text-[#91918E]">
                            INCOMPLETE
                          </span>
                        ) : row.flagged ? (
                          <span className="rounded border border-[#FF3B30]/40 bg-[#FF3B30]/10 px-2 py-0.5 text-[#FF3B30]">
                            FLAGGED
                          </span>
                        ) : (
                          <span className="rounded border border-[#2EE59D]/40 bg-[#2EE59D]/10 px-2 py-0.5 text-[#2EE59D]">
                            VERIFIED
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 font-mono font-bold text-[#F2F1ED] tabular-nums">
                        {row.wpm ?? "—"}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-[#91918E] tabular-nums">
                        {row.rawWpm ?? "—"}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-[#2EE59D] tabular-nums">
                        {row.accuracy !== null ? `${row.accuracy}%` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

export default function ResultsPage({ params, searchParams }: ResultsPageProps) {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <Suspense
        fallback={
          <div className="p-10 font-mono text-xs text-[#91918E] uppercase">
            LOADING RESULTS...
          </div>
        }
      >
        <ResultsContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
