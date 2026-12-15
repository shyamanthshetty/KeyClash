import { Suspense } from "react";
import { InviteeLandingClient } from "@/components/challenge/InviteeLandingClient";
import { getInviteeByToken } from "@/lib/db/queries/invitee";

interface ChallengeLandingProps {
  params: Promise<{ token: string }>;
}

function getBlockedReason(
  status: "active" | "closed",
  deadline: Date,
  attemptsRemaining: number
): string | null {
  if (status === "closed") return "This challenge has been closed by the organizer.";
  if (deadline.getTime() <= Date.now()) return "The deadline for this challenge has passed.";
  if (attemptsRemaining <= 0) return "You have used all available attempts for this challenge.";
  return null;
}

async function ChallengeLandingContent({ params }: ChallengeLandingProps) {
  const { token } = await params;
  const invitee = await getInviteeByToken(token);

  if (!invitee) {
    return (
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <h1 className="text-xl font-bold text-white">Invalid Invite Link</h1>
        <p className="mt-2 text-sm text-zinc-400">
          This challenge link is invalid or has been removed. Please check with the
          organizer for a valid link.
        </p>
      </div>
    );
  }

  const attemptsRemaining = Math.max(0, invitee.maxAttempts - invitee.attemptsUsed);
  const blockedReason = getBlockedReason(
    invitee.status,
    invitee.deadline,
    attemptsRemaining
  );
  const canStart = blockedReason === null;

  return (
    <div className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8">
      <div className="flex items-center gap-3 border-b border-zinc-800 pb-5">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400 font-mono text-lg font-bold text-zinc-950">
          K
        </span>
        <div>
          <div className="text-xs uppercase tracking-wider text-zinc-400">
            KeyClash Challenge
          </div>
          <h1 className="text-xl font-bold text-white">{invitee.title}</h1>
        </div>
      </div>

      <div className="my-6 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
          <div className="text-xs text-zinc-400">Format</div>
          <div className="mt-1 font-mono text-sm font-semibold text-zinc-100">
            {invitee.mode === "time"
              ? `${invitee.amount}s`
              : `${invitee.amount} words`}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
          <div className="text-xs text-zinc-400">Attempts Left</div>
          <div className="mt-1 font-mono text-sm font-semibold text-amber-400">
            {attemptsRemaining} / {invitee.maxAttempts}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
          <div className="text-xs text-zinc-400">Deadline</div>
          <div className="mt-1 text-xs font-medium text-zinc-200">
            {invitee.deadline.toLocaleString("en-US", {
              dateStyle: "short",
              timeStyle: "short",
            })}
          </div>
        </div>
      </div>

      <InviteeLandingClient
        token={token}
        initialDisplayName={invitee.displayName}
        nameLocked={invitee.nameLocked}
        attemptsRemaining={attemptsRemaining}
        canStart={canStart}
        blockedReason={blockedReason}
      />
    </div>
  );
}

export default function ChallengeLandingPage({ params }: ChallengeLandingProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950 px-6 py-12 text-zinc-100">
      <Suspense fallback={<div className="text-sm text-zinc-400">Loading challenge...</div>}>
        <ChallengeLandingContent params={params} />
      </Suspense>
    </div>
  );
}
