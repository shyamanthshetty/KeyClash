import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth, signOut } from "@/auth";
import { KeyClashLogoMark } from "@/components/ui/KeyClashLogoMark";
import { LoadingPanel } from "@/components/ui/LoadingPanel";
import { getHttpDb } from "@/lib/db";
import { attempts, challenges, invitees, practiceRuns } from "@/lib/db/schema";

interface UnifiedRun {
  id: string;
  source: "CHALLENGE" | "PRACTICE";
  label: string;
  mode: "time" | "words";
  amount: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  flagged: boolean;
  createdAt: Date;
}

function formatMode(mode: "time" | "words", amount: number): string {
  return mode === "time" ? `${amount}s` : `${amount}w`;
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

async function loadDashboardData(userId: string) {
  const db = getHttpDb();
  const [assignedChallenges, challengeAttempts, userPracticeRuns] =
    await Promise.all([
      db
        .select({
          inviteeId: invitees.id,
          token: invitees.token,
          attemptsUsed: invitees.attemptsUsed,
          challengeId: challenges.id,
          title: challenges.title,
          mode: challenges.mode,
          amount: challenges.amount,
          deadline: challenges.deadline,
          maxAttempts: challenges.maxAttempts,
          status: challenges.status,
        })
        .from(invitees)
        .innerJoin(challenges, eq(invitees.challengeId, challenges.id))
        .where(eq(invitees.userId, userId))
        .orderBy(desc(invitees.createdAt)),
      db
        .select({
          id: attempts.id,
          wpm: attempts.wpm,
          rawWpm: attempts.rawWpm,
          accuracy: attempts.accuracy,
          missedLetters: attempts.missedLetters,
          flagged: attempts.flagged,
          finishedAt: attempts.finishedAt,
          startedAt: attempts.startedAt,
          title: challenges.title,
          mode: challenges.mode,
          amount: challenges.amount,
        })
        .from(attempts)
        .innerJoin(challenges, eq(attempts.challengeId, challenges.id))
        .where(
          and(eq(attempts.userId, userId), eq(attempts.status, "completed"))
        )
        .orderBy(desc(attempts.finishedAt)),
      db
        .select()
        .from(practiceRuns)
        .where(eq(practiceRuns.userId, userId))
        .orderBy(desc(practiceRuns.createdAt)),
    ]);

  const nowMs = Date.now();
  const assignedChallengeCards = assignedChallenges.map((c) => ({
    ...c,
    expired: c.deadline.getTime() <= nowMs,
    remaining: Math.max(0, c.maxAttempts - c.attemptsUsed),
  }));

  return {
    assignedChallengeCards,
    challengeAttempts,
    userPracticeRuns,
  };
}

async function DashboardContent() {
  await connection();
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const userId = session.user.id;
  const isAdmin =
    session.user.role === "admin" || session.user.role === "superadmin";
  const { assignedChallengeCards, challengeAttempts, userPracticeRuns } =
    await loadDashboardData(userId);

  const unifiedRuns: UnifiedRun[] = [
    ...challengeAttempts.map((a) => ({
      id: a.id,
      source: "CHALLENGE" as const,
      label: a.title,
      mode: a.mode,
      amount: a.amount,
      wpm: a.wpm ?? 0,
      rawWpm: a.rawWpm ?? 0,
      accuracy: a.accuracy ?? 0,
      flagged: a.flagged,
      createdAt: a.finishedAt ?? a.startedAt,
    })),
    ...userPracticeRuns.map((p) => ({
      id: p.id,
      source: "PRACTICE" as const,
      label: "Calibration Practice",
      mode: p.mode,
      amount: p.amount,
      wpm: p.wpm,
      rawWpm: p.rawWpm,
      accuracy: p.accuracy,
      flagged: false,
      createdAt: p.createdAt,
    })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const totalRuns = unifiedRuns.length;
  const bestWpm =
    totalRuns > 0 ? Math.max(...unifiedRuns.map((r) => r.wpm)) : 0;
  const avgWpm =
    totalRuns > 0
      ? Math.round(unifiedRuns.reduce((s, r) => s + r.wpm, 0) / totalRuns)
      : 0;
  const avgAccuracy =
    totalRuns > 0
      ? (
          unifiedRuns.reduce((s, r) => s + r.accuracy, 0) / totalRuns
        ).toFixed(1)
      : "0.0";

  const missedTotals: Record<string, number> = {};
  for (const row of challengeAttempts) {
    for (const [char, count] of Object.entries(row.missedLetters ?? {})) {
      missedTotals[char] = (missedTotals[char] ?? 0) + count;
    }
  }
  for (const row of userPracticeRuns) {
    for (const [char, count] of Object.entries(row.missedLetters ?? {})) {
      missedTotals[char] = (missedTotals[char] ?? 0) + count;
    }
  }

  const topMissed = Object.entries(missedTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);
  const maxMissedCount = topMissed[0]?.[1] ?? 1;

  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <header className="border-b border-[#2E302C] bg-[#191A18]">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-4 px-6 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <KeyClashLogoMark />
            <span className="font-headline text-[22px] tracking-wide text-[#F2F1ED] uppercase">
              KEYCLASH
            </span>
          </Link>

          <nav className="flex flex-wrap items-center gap-5">
            <Link
              href="/practice"
              className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase transition-colors duration-80 hover:text-[#F2F1ED]"
            >
              PRACTICE
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase transition-colors duration-80 hover:text-[#FF5500]/80"
              >
                ADMIN
              </Link>
            )}
            <span className="rounded border border-[#2E302C] bg-[#222420] px-2.5 py-1 font-mono text-[11px] text-[#F2F1ED]">
              {session.user.username
                ? `@${session.user.username}`
                : session.user.email}
            </span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button
                type="submit"
                className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase transition-colors duration-80 hover:text-[#FF3B30]"
              >
                SIGN OUT
              </button>
            </form>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2E302C] pb-6">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase">
              CONTESTANT TELEMETRY
            </div>
            <h1 className="mt-1 font-headline text-[34px] leading-none tracking-wide text-[#F2F1ED] uppercase">
              {session.user.username
                ? `@${session.user.username}`
                : session.user.email}
            </h1>
          </div>
          <Link
            href="/practice"
            className="rounded border border-[#FF5500] bg-[#FF5500] px-5 py-2.5 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#FF5500]/90"
          >
            START PRACTICE RUN
          </Link>
        </div>

        {/* Summary KPIs */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded border border-[#2E302C] bg-[#1E201D] p-5">
            <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              TOTAL RUNS
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-[#F2F1ED] tabular-nums">
              {totalRuns}
            </div>
          </div>
          <div className="rounded border border-[#2E302C] bg-[#1E201D] p-5">
            <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              BEST WPM
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-[#FF5500] tabular-nums">
              {bestWpm}
            </div>
          </div>
          <div className="rounded border border-[#2E302C] bg-[#1E201D] p-5">
            <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              AVG WPM
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-[#F2F1ED] tabular-nums">
              {avgWpm}
            </div>
          </div>
          <div className="rounded border border-[#2E302C] bg-[#1E201D] p-5">
            <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              AVG ACCURACY
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-[#2EE59D] tabular-nums">
              {avgAccuracy}%
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Assigned Challenges */}
          <section className="flex flex-col gap-4 lg:col-span-2">
            <div className="flex items-center justify-between border-b border-[#2E302C] pb-3">
              <h2 className="font-headline text-xl tracking-wide text-[#F2F1ED] uppercase">
                ASSIGNED CHALLENGES
              </h2>
              <span className="font-mono text-xs text-[#91918E] tabular-nums">
                {assignedChallengeCards.length} TAGGED
              </span>
            </div>

            {assignedChallengeCards.length === 0 ? (
              <div className="rounded border border-[#2E302C] bg-[#1E201D] p-6 font-mono text-xs text-[#91918E]">
                NO TAGGED CHALLENGES YET. OPEN AN INVITE LINK WHILE SIGNED IN OR
                ASK AN ADMIN TO TAG YOUR USERNAME.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {assignedChallengeCards.map((c) => {
                  return (
                    <div
                      key={c.inviteeId}
                      className="flex flex-wrap items-center justify-between gap-4 rounded border border-[#2E302C] bg-[#1E201D] p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-[#F2F1ED]">
                            {c.title}
                          </span>
                          <span className="rounded border border-[#2E302C] bg-[#222420] px-2 py-0.5 font-mono text-[10px] text-[#91918E] uppercase">
                            {formatMode(c.mode, c.amount)}
                          </span>
                          {c.status === "closed" || c.expired ? (
                            <span className="rounded border border-[#FF3B30]/40 bg-[#FF3B30]/10 px-2 py-0.5 font-mono text-[10px] text-[#FF3B30] uppercase">
                              CLOSED
                            </span>
                          ) : (
                            <span className="rounded border border-[#2EE59D]/40 bg-[#2EE59D]/10 px-2 py-0.5 font-mono text-[10px] text-[#2EE59D] uppercase">
                              OPEN
                            </span>
                          )}
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-[#91918E] tabular-nums">
                          ATTEMPTS: {c.attemptsUsed}/{c.maxAttempts} ({c.remaining}{" "}
                          LEFT) • DEADLINE: {formatDate(c.deadline)}
                        </div>
                      </div>
                      <Link
                        href={`/c/${c.token}`}
                        className="rounded border border-[#2E302C] bg-[#222420] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500] hover:text-[#FF5500]"
                      >
                        OPEN ARENA →
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Lifetime Missed Letters */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#2E302C] pb-3">
              <h2 className="font-headline text-xl tracking-wide text-[#F2F1ED] uppercase">
                MISSED KEYS
              </h2>
              <span className="font-mono text-xs text-[#91918E] uppercase">
                LIFETIME
              </span>
            </div>

            {topMissed.length === 0 ? (
              <div className="rounded border border-[#2E302C] bg-[#1E201D] p-6 font-mono text-xs text-[#91918E]">
                NO MISSED KEYSTROKES RECORDED YET. COMPLETE A CHALLENGE OR
                PRACTICE RUN TO TRACK ACCURACY WEAK SPOTS.
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 rounded border border-[#2E302C] bg-[#1E201D] p-5">
                {topMissed.map(([letter, count]) => {
                  const pct = Math.max(
                    8,
                    Math.round((count / maxMissedCount) * 100)
                  );
                  return (
                    <div key={letter} className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#2E302C] bg-[#222420] font-mono text-xs font-bold text-[#F2F1ED] uppercase">
                        {letter === " " ? "SPC" : letter}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded bg-[#191A18]">
                        <div
                          className="h-full bg-[#FF5500]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono text-xs text-[#91918E] tabular-nums">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Full Run History */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-[#2E302C] pb-3">
            <h2 className="font-headline text-xl tracking-wide text-[#F2F1ED] uppercase">
              RUN HISTORY
            </h2>
            <span className="font-mono text-xs text-[#91918E] tabular-nums">
              {totalRuns} TOTAL
            </span>
          </div>

          {unifiedRuns.length === 0 ? (
            <div className="rounded border border-[#2E302C] bg-[#1E201D] p-6 font-mono text-xs text-[#91918E]">
              NO COMPLETED RUNS YET.
            </div>
          ) : (
            <div className="overflow-x-auto rounded border border-[#2E302C] bg-[#1E201D]">
              <table className="w-full border-collapse text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-[#2E302C] bg-[#222420] text-[10px] tracking-[0.1em] text-[#91918E] uppercase">
                    <th className="px-4 py-3">TYPE</th>
                    <th className="px-4 py-3">SESSION</th>
                    <th className="px-4 py-3">MODE</th>
                    <th className="px-4 py-3 text-right">WPM</th>
                    <th className="px-4 py-3 text-right">RAW</th>
                    <th className="px-4 py-3 text-right">ACCURACY</th>
                    <th className="px-4 py-3 text-right">DATE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E302C]">
                  {unifiedRuns.map((run) => (
                    <tr
                      key={`${run.source}-${run.id}`}
                      className="transition-colors duration-80 hover:bg-[#222420]/60"
                    >
                      <td className="px-4 py-3">
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            run.source === "CHALLENGE"
                              ? "border-[#FF5500]/40 bg-[#FF5500]/10 text-[#FF5500]"
                              : "border-[#2E302C] bg-[#222420] text-[#91918E]"
                          }`}
                        >
                          {run.source}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#F2F1ED]">
                        <span>{run.label}</span>
                        {run.flagged && (
                          <span className="ml-2 rounded border border-[#FF3B30]/40 bg-[#FF3B30]/10 px-1.5 py-0.5 text-[10px] text-[#FF3B30] uppercase">
                            FLAGGED
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#91918E] uppercase">
                        {formatMode(run.mode, run.amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#FF5500] tabular-nums">
                        {run.wpm}
                      </td>
                      <td className="px-4 py-3 text-right text-[#91918E] tabular-nums">
                        {run.rawWpm}
                      </td>
                      <td className="px-4 py-3 text-right text-[#2EE59D] tabular-nums">
                        {run.accuracy.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right text-[#91918E] tabular-nums">
                        {formatDate(run.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<LoadingPanel label="LOADING TELEMETRY..." />}>
      <DashboardContent />
    </Suspense>
  );
}
