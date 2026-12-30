import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { ContestantHeader } from "@/components/challenge/ContestantHeader";
import { LoadingPanel } from "@/components/ui/LoadingPanel";
import { getHttpDb } from "@/lib/db";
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
          <h1 className="font-headline text-2xl text-[#F2F1ED] uppercase">
            INVALID INVITE LINK
          </h1>
          <p className="mt-2 text-sm text-[#91918E]">
            This challenge link could not be found.
          </p>
        </div>
      </div>
    );
  }

  const db = getHttpDb();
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

  // Chronological order for Best-of-N comparison cards
  const chronologicalAttempts = [...attemptRows].reverse();

  return (
    <>
      <ContestantHeader
        token={token}
        title={invitee.title}
        displayName={invitee.displayName}
        format={formatLabel}
        activeTab="results"
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E302C] pb-5">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#2EE59D] uppercase">
              {invitee.displayName} {"//"} {formatLabel}
            </div>
            <h1 className="mt-1 font-headline text-[28px] leading-[34px] tracking-wide text-[#F2F1ED] uppercase">
              SESSION TELEMETRY SUMMARY
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canRetry && (
              <a
                href={`/c/${token}`}
                className="rounded border border-[#FF5500] bg-[#FF5500] px-4 py-2 font-mono text-[11px] font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:border-[#E9E6DF] hover:bg-[#E9E6DF]"
              >
                RETRY ATTEMPT ({attemptsRemaining} LEFT)
              </a>
            )}
            <Link
              href={`/c/${token}/leaderboard`}
              className="rounded border border-[#2E302C] bg-[#222420] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#464744] hover:bg-[#2A2C27]"
            >
              VIEW LEADERBOARD
            </Link>
          </div>
        </header>

        {/* Primary 3-Column Tabular Readout */}
        <section className="grid grid-cols-1 divide-y divide-[#2E302C] rounded border border-[#2E302C] bg-[#1E201D] md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="flex flex-col gap-2 p-7">
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              LATEST NET WPM
            </span>
            <span className="font-display text-[44px] leading-none font-bold text-[#FF5500] tabular-nums sm:text-[56px]">
              {currentRun?.wpm ?? "—"}
            </span>
            <span className="text-xs text-[#91918E]">
              {currentRun
                ? currentRun.flagged
                  ? "Flagged for admin review"
                  : "Verified keystroke replay"
                : "No completed runs yet"}
            </span>
          </div>

          <div className="flex flex-col gap-2 p-7">
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              ACCURACY
            </span>
            <span className="font-display text-[44px] leading-none font-bold text-[#2EE59D] tabular-nums sm:text-[56px]">
              {currentRun?.accuracy !== null && currentRun?.accuracy !== undefined
                ? `${currentRun.accuracy}%`
                : "—"}
            </span>
            <span className="text-xs text-[#91918E]">
              Best eligible: {bestUnflagged ? `${bestUnflagged.wpm} WPM` : "None yet"}
            </span>
          </div>

          <div className="flex flex-col gap-2 p-7">
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              RAW WPM
            </span>
            <span className="font-display text-[44px] leading-none font-bold text-[#F2F1ED] tabular-nums sm:text-[56px]">
              {currentRun?.rawWpm ?? "—"}
            </span>
            <span className="font-mono text-xs text-[#91918E] tabular-nums">
              {attemptsRemaining} OF {invitee.maxAttempts} ATTEMPTS REMAINING
            </span>
          </div>
        </section>

        {/* Best-of-N Comparison Cards */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              BEST-OF-{invitee.maxAttempts} COMPARISON
            </h2>
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
              {attemptRows.length} RECORDED
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {Array.from({ length: invitee.maxAttempts }).map((_, i) => {
              const attempt = chronologicalAttempts[i];
              const isBest = Boolean(attempt && bestUnflagged?.id === attempt.id);
              const label = `ATTEMPT ${String(i + 1).padStart(2, "0")}`;

              if (!attempt) {
                return (
                  <article
                    key={label}
                    className="flex flex-col justify-between gap-4 rounded border border-dashed border-[#2E302C] bg-[#191A18] p-5"
                  >
                    <header className="flex items-center justify-between border-b border-[#2E302C] pb-2">
                      <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                        {label}
                      </span>
                      <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#91918E] uppercase">
                        AVAILABLE
                      </span>
                    </header>
                    <div className="font-mono text-sm text-[#91918E]">—</div>
                  </article>
                );
              }

              return (
                <article
                  key={attempt.id}
                  className={`flex flex-col justify-between gap-4 rounded border p-5 ${
                    isBest
                      ? "border-[#FF5500] bg-[#222420]"
                      : "border-[#2E302C] bg-[#1E201D]"
                  }`}
                >
                  <header className="flex items-center justify-between border-b border-[#2E302C] pb-2">
                    <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#F2F1ED] uppercase">
                      {label}
                    </span>
                    {isBest ? (
                      <span className="rounded-xs bg-[#FF5500] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.08em] text-[#191A18] uppercase">
                        BEST RUN
                      </span>
                    ) : attempt.status !== "completed" ? (
                      <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#91918E] uppercase">
                        INCOMPLETE
                      </span>
                    ) : attempt.flagged ? (
                      <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#FF3B30] uppercase">
                        FLAGGED
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#91918E] uppercase">
                        RECORDED
                      </span>
                    )}
                  </header>

                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-2xl font-bold text-[#F2F1ED] tabular-nums">
                      {attempt.wpm !== null ? `${attempt.wpm} WPM` : "—"}
                    </span>
                    <span className="font-mono text-xs text-[#2EE59D] tabular-nums">
                      {attempt.accuracy !== null ? `${attempt.accuracy}%` : "—"}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Attempt History Table */}
        <section className="overflow-hidden rounded border border-[#2E302C] bg-[#1E201D]">
          <div className="border-b border-[#2E302C] px-6 py-4">
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
              ATTEMPT LOG ({attemptRows.length} / {invitee.maxAttempts})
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
                          <span className="rounded-xs border border-[#2E302C] bg-[#222420] px-2 py-0.5 text-[#91918E]">
                            INCOMPLETE
                          </span>
                        ) : row.flagged ? (
                          <span className="rounded-xs border border-[#FF3B30]/40 bg-[#FF3B30]/10 px-2 py-0.5 text-[#FF3B30]">
                            FLAGGED
                          </span>
                        ) : (
                          <span className="rounded-xs border border-[#2EE59D]/40 bg-[#2EE59D]/10 px-2 py-0.5 text-[#2EE59D]">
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
      <Suspense fallback={<LoadingPanel label="LOADING RESULTS..." />}>
        <ResultsContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
