import { Suspense } from "react";
import { ContestantHeader } from "@/components/challenge/ContestantHeader";
import { LeaderboardClient } from "@/components/challenge/LeaderboardClient";
import { LoadingPanel } from "@/components/ui/LoadingPanel";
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

  const rows = await getChallengeLeaderboard(invitee.challengeId);
  const initialEntries = rows.map((row) => ({
    rank: row.rank,
    displayName: row.displayName,
    wpm: row.wpm,
    accuracy: row.accuracy,
    isCurrentInvitee: row.inviteeId === invitee.inviteeId,
  }));
  const formatLabel =
    invitee.mode === "time" ? `${invitee.amount}S` : `${invitee.amount} WORDS`;

  return (
    <>
      <ContestantHeader
        token={token}
        title={invitee.title}
        displayName={invitee.displayName}
        format={formatLabel}
        activeTab="leaderboard"
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-10 sm:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2E302C] pb-5">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase">
              LIVE STANDINGS // {formatLabel}
            </div>
            <h1 className="mt-1 font-headline text-[28px] leading-[34px] tracking-wide text-[#F2F1ED] uppercase">
              {invitee.title}
            </h1>
          </div>
          <div className="flex items-center gap-2 rounded border border-[#2E302C] bg-[#1E201D] px-3 py-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#2EE59D]" />
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#2EE59D] uppercase">
              TELEMETRY SYNCED
            </span>
          </div>
        </header>

        <LeaderboardClient
          token={token}
          initialEntries={initialEntries}
          initialUpdatedAt={new Date().toISOString()}
        />
      </main>
    </>
  );
}

export default function LeaderboardPage({ params }: LeaderboardPageProps) {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <Suspense fallback={<LoadingPanel label="LOADING LEADERBOARD..." />}>
        <LeaderboardContent params={params} />
      </Suspense>
    </div>
  );
}
