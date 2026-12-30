import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AttemptReviewTable } from "@/components/admin/AttemptReviewTable";
import { ChallengeControls } from "@/components/admin/ChallengeControls";
import { InviteeManager } from "@/components/admin/InviteeManager";
import { LoadingPanel } from "@/components/ui/LoadingPanel";
import { requireAdminOrRedirect } from "@/lib/auth";
import { getHttpDb } from "@/lib/db";
import { getChallengeLeaderboard } from "@/lib/db/queries/leaderboard";
import { attempts, auditLogs, challenges, invitees } from "@/lib/db/schema";

interface ChallengeDetailProps {
  params: Promise<{ id: string }>;
}

function getChallengeStatusLabel(status: "active" | "closed", deadline: Date): string {
  if (status === "closed") return "CLOSED";
  return deadline.getTime() <= Date.now() ? "EXPIRED" : "ACTIVE";
}

async function ChallengeDetailContent({ params }: ChallengeDetailProps) {
  const admin = await requireAdminOrRedirect();
  const { id } = await params;

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    notFound();
  }

  const db = getHttpDb();
  const [challenge] = await db
    .select()
    .from(challenges)
    .where(eq(challenges.id, id))
    .limit(1);

  if (!challenge) {
    notFound();
  }

  const [inviteeRows, attemptRows, leaderboard, recentLogs] = await Promise.all([
    db
      .select({
        id: invitees.id,
        token: invitees.token,
        displayName: invitees.displayName,
        nameLocked: invitees.nameLocked,
        attemptsUsed: invitees.attemptsUsed,
      })
      .from(invitees)
      .where(eq(invitees.challengeId, challenge.id))
      .orderBy(asc(invitees.createdAt)),
    db
      .select({
        id: attempts.id,
        inviteeId: attempts.inviteeId,
        displayName: invitees.displayName,
        status: attempts.status,
        wpm: attempts.wpm,
        rawWpm: attempts.rawWpm,
        accuracy: attempts.accuracy,
        flagged: attempts.flagged,
        flagReasons: attempts.flagReasons,
        reviewedByAdmin: attempts.reviewedByAdmin,
        startedAt: attempts.startedAt,
        keystrokes: attempts.keystrokes,
      })
      .from(attempts)
      .innerJoin(invitees, eq(attempts.inviteeId, invitees.id))
      .where(eq(attempts.challengeId, challenge.id))
      .orderBy(desc(attempts.startedAt)),
    getChallengeLeaderboard(challenge.id),
    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(eq(auditLogs.challengeId, challenge.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(10),
  ]);

  const statusLabel = getChallengeStatusLabel(challenge.status, challenge.deadline);
  const completedVerified = attemptRows.filter(
    (a) => a.status === "completed" && !a.flagged && a.wpm !== null
  );
  const completedCount = attemptRows.filter((a) => a.status === "completed").length;
  const avgWpm =
    completedVerified.length > 0
      ? Math.round(
          completedVerified.reduce((sum, a) => sum + (a.wpm ?? 0), 0) /
            completedVerified.length
        )
      : 0;
  const topWpm = leaderboard[0]?.wpm ?? 0;

  const bestByInvitee = new Map<string, number>();
  for (const entry of leaderboard) {
    bestByInvitee.set(entry.inviteeId, entry.wpm);
  }

  return (
    <>
      <AdminHeader email={admin.email} role={admin.role} activeNav="challenges" />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10 sm:px-8">
        <div>
          <Link
            href="/admin"
            className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase hover:text-[#FF5500]"
          >
            ← CHALLENGES
          </Link>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-4 border-b border-[#2E302C] pb-5">
            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-[28px] leading-[34px] tracking-wide text-[#F2F1ED] uppercase">
                {challenge.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase tabular-nums">
                <span
                  className={`rounded-xs px-2 py-0.5 ${
                    statusLabel === "ACTIVE"
                      ? "bg-[#2EE59D] text-[#191A18]"
                      : statusLabel === "EXPIRED"
                        ? "bg-[#FF5500] text-[#191A18]"
                        : "border border-[#2E302C] bg-[#222420] text-[#91918E]"
                  }`}
                >
                  {statusLabel}
                </span>
                <span className="rounded-xs border border-[#2E302C] bg-[#222420] px-2 py-0.5 text-[#F2F1ED]">
                  FORMAT:{" "}
                  {challenge.mode === "time"
                    ? `${challenge.amount}S`
                    : `${challenge.amount} WORDS`}
                </span>
                <span className="rounded-xs border border-[#2E302C] bg-[#222420] px-2 py-0.5 text-[#F2F1ED]">
                  MAX ATTEMPTS: {challenge.maxAttempts}
                </span>
                <span className="rounded-xs border border-[#464744] bg-[#222420] px-2 py-0.5 text-[#FF5500]">
                  SEED: {challenge.seed}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 5-Cell Telemetry Strip */}
        <div className="grid grid-cols-2 divide-y divide-[#2E302C] rounded border border-[#2E302C] bg-[#1E201D] md:grid-cols-5 md:divide-x md:divide-y-0">
          <div className="flex flex-col gap-1 p-5">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              INVITED
            </div>
            <div className="font-display text-3xl font-bold text-[#F2F1ED] tabular-nums sm:text-[40px] sm:leading-[48px]">
              {inviteeRows.length}
            </div>
          </div>
          <div className="flex flex-col gap-1 p-5">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              STARTED RUNS
            </div>
            <div className="font-display text-3xl font-bold text-[#F2F1ED] tabular-nums sm:text-[40px] sm:leading-[48px]">
              {attemptRows.length}
            </div>
          </div>
          <div className="flex flex-col gap-1 p-5">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              COMPLETED RUNS
            </div>
            <div className="font-display text-3xl font-bold text-[#2EE59D] tabular-nums sm:text-[40px] sm:leading-[48px]">
              {completedCount}
            </div>
          </div>
          <div className="flex flex-col gap-1 p-5">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              AVERAGE WPM
            </div>
            <div className="font-display text-3xl font-bold text-[#F2F1ED] tabular-nums sm:text-[40px] sm:leading-[48px]">
              {avgWpm}
            </div>
          </div>
          <div className="col-span-2 flex flex-col gap-1 p-5 md:col-span-1">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              TOP WPM
            </div>
            <div className="font-display text-3xl font-bold text-[#FF5500] tabular-nums sm:text-[40px] sm:leading-[48px]">
              {topWpm}
            </div>
          </div>
        </div>

        {/* Admin Controls */}
        <ChallengeControls
          challengeId={challenge.id}
          status={challenge.status}
          currentDeadlineIso={challenge.deadline.toISOString()}
        />

        {/* Leaderboard Preview */}
        <section className="overflow-hidden border border-[#2E302C] bg-[#1E201D]">
          <div className="border-b border-[#2E302C] px-6 py-4">
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
              RANKED LEADERBOARD ({leaderboard.length})
            </h2>
          </div>
          {leaderboard.length === 0 ? (
            <p className="px-6 py-6 text-sm text-[#91918E]">
              No verified completed runs yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#2E302C] bg-[#222420] font-mono text-[11px] tracking-[0.1em] text-[#91918E] uppercase">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Rank</th>
                    <th className="px-6 py-3 font-semibold">Participant</th>
                    <th className="px-6 py-3 font-semibold">Best WPM</th>
                    <th className="px-6 py-3 font-semibold">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E302C]">
                  {leaderboard.map((entry) => (
                    <tr key={entry.inviteeId} className="hover:bg-[#222420]">
                      <td className="px-6 py-3 font-mono font-bold text-[#FF5500] tabular-nums">
                        #{String(entry.rank).padStart(2, "0")}
                      </td>
                      <td className="px-6 py-3 font-medium text-[#F2F1ED]">
                        {entry.displayName}
                      </td>
                      <td className="px-6 py-3 font-mono font-bold text-[#F2F1ED] tabular-nums">
                        {entry.wpm}
                      </td>
                      <td className="px-6 py-3 font-mono text-[#2EE59D] tabular-nums">
                        {entry.accuracy}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Invitee Management */}
        <InviteeManager
          challengeId={challenge.id}
          maxAttempts={challenge.maxAttempts}
          invitees={inviteeRows.map((inv) => ({
            ...inv,
            bestWpm: bestByInvitee.get(inv.id) ?? null,
          }))}
        />

        {/* Attempt Drill-Down */}
        <AttemptReviewTable
          challengeId={challenge.id}
          attempts={attemptRows.map((a) => ({
            id: a.id,
            displayName: a.displayName,
            status: a.status,
            wpm: a.wpm,
            rawWpm: a.rawWpm,
            accuracy: a.accuracy,
            flagged: a.flagged,
            flagReasons: a.flagReasons,
            reviewedByAdmin: a.reviewedByAdmin,
            startedAtIso: a.startedAt.toISOString(),
            keystrokeCount: Array.isArray(a.keystrokes) ? a.keystrokes.length : 0,
          }))}
        />

        {/* Recent Audit Log */}
        {recentLogs.length > 0 && (
          <section className="rounded border border-[#2E302C] bg-[#1E201D] p-6">
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              RECENT AUDIT LOG
            </h2>
            <ul className="mt-3 divide-y divide-[#2E302C] font-mono text-xs text-[#91918E]">
              {recentLogs.map((log) => (
                <li key={log.id} className="flex items-center justify-between py-2.5">
                  <span className="text-[#F2F1ED] uppercase">{log.action}</span>
                  <span className="tabular-nums">
                    {log.createdAt.toLocaleString("en-US", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}

export default function ChallengeDetailPage({ params }: ChallengeDetailProps) {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <Suspense fallback={<LoadingPanel label="LOADING CHALLENGE..." />}>
        <ChallengeDetailContent params={params} />
      </Suspense>
    </div>
  );
}
