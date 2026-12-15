import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AttemptReviewTable } from "@/components/admin/AttemptReviewTable";
import { ChallengeControls } from "@/components/admin/ChallengeControls";
import { InviteeManager } from "@/components/admin/InviteeManager";
import { requireAdminOrRedirect } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getChallengeLeaderboard } from "@/lib/db/queries/leaderboard";
import { attempts, auditLogs, challenges, invitees } from "@/lib/db/schema";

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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10">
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
              · Max {challenge.maxAttempts} attempts · Status: {statusLabel} · Seed:{" "}
              <code className="text-amber-300">{challenge.seed}</code>
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-5">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Invited</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white">
            {inviteeRows.length}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Started Runs</div>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-200">
            {attemptRows.length}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Completed Runs</div>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-200">
            {completedCount}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Average WPM</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">
            {avgWpm}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="text-xs text-zinc-400">Top WPM</div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-400">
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
      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
        <div className="border-b border-zinc-800 px-6 py-4">
          <h2 className="text-base font-semibold text-white">
            Leaderboard ({leaderboard.length})
          </h2>
        </div>
        {leaderboard.length === 0 ? (
          <p className="px-6 py-6 text-sm text-zinc-400">
            No verified completed runs yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-6 py-3 font-medium">Rank</th>
                  <th className="px-6 py-3 font-medium">Participant</th>
                  <th className="px-6 py-3 font-medium">Best WPM</th>
                  <th className="px-6 py-3 font-medium">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {leaderboard.map((entry) => (
                  <tr key={entry.inviteeId}>
                    <td className="px-6 py-3 font-mono font-bold text-amber-400">
                      #{entry.rank}
                    </td>
                    <td className="px-6 py-3 font-medium text-white">
                      {entry.displayName}
                    </td>
                    <td className="px-6 py-3 font-mono text-zinc-100">{entry.wpm}</td>
                    <td className="px-6 py-3 font-mono text-emerald-400">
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
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="text-base font-semibold text-white">Recent Audit Log</h2>
          <ul className="mt-3 divide-y divide-zinc-800/70 text-xs text-zinc-400">
            {recentLogs.map((log) => (
              <li key={log.id} className="flex items-center justify-between py-2">
                <span className="font-mono text-zinc-200">{log.action}</span>
                <span>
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
