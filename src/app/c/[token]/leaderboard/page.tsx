import Link from "next/link";
import { Suspense } from "react";
import { LeaderboardClient } from "@/components/challenge/LeaderboardClient";
import { getInviteeByToken } from "@/lib/db/queries/invitee";
import { getChallengeLeaderboard } from "@/lib/db/queries/leaderboard";

interface LeaderboardPageProps {
  params: Promise<{ token: string }>;
}

async function LeaderboardContent({ params }: LeaderboardPageProps) {
  const { token } = await params;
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

  const rows = await getChallengeLeaderboard(invitee.challengeId);
  const initialEntries = rows.map((row) => ({
    rank: row.rank,
    displayName: row.displayName,
    wpm: row.wpm,
    accuracy: row.accuracy,
    isCurrentInvitee: row.inviteeId === invitee.inviteeId,
  }));

  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <div className="text-xs uppercase tracking-wider text-zinc-400">
            KeyClash Live Leaderboard
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">{invitee.title}</h1>
          <p className="mt-1 text-xs text-zinc-400">
            {invitee.mode === "time"
              ? `${invitee.amount}s time`
              : `${invitee.amount} words`}{" "}
            · Ranked by best verified run
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/c/${token}/results`}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
          >
            My Results
          </Link>
          <Link
            href={`/c/${token}`}
            className="rounded-lg bg-amber-400 px-3.5 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
          >
            Challenge Home
          </Link>
        </div>
      </header>

      <LeaderboardClient
        token={token}
        initialEntries={initialEntries}
        initialUpdatedAt={new Date().toISOString()}
      />
    </div>
  );
}

export default function LeaderboardPage({ params }: LeaderboardPageProps) {
  return (
    <div className="flex flex-1 flex-col items-center bg-zinc-950 px-6 py-12 text-zinc-100">
      <Suspense fallback={<div className="text-sm text-zinc-400">Loading leaderboard...</div>}>
        <LeaderboardContent params={params} />
      </Suspense>
    </div>
  );
}
