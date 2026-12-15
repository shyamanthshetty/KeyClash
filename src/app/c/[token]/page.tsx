import Link from "next/link";
import { Suspense } from "react";
import { ContestantHeader } from "@/components/challenge/ContestantHeader";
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
  if (status === "closed") return "THIS CHALLENGE HAS BEEN CLOSED BY THE ORGANIZER.";
  if (deadline.getTime() <= Date.now()) return "THE DEADLINE FOR THIS CHALLENGE HAS PASSED.";
  if (attemptsRemaining <= 0) return "YOU HAVE USED ALL AVAILABLE ATTEMPTS.";
  return null;
}

async function ChallengeLandingContent({ params }: ChallengeLandingProps) {
  const { token } = await params;
  const invitee = await getInviteeByToken(token);

  if (!invitee) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-lg rounded border border-[#2E302C] bg-[#1E201D] p-8 text-center">
          <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF3B30] uppercase">
            ERR 404 · INVALID TOKEN
          </div>
          <h1 className="mt-2 font-display text-2xl tracking-wide text-[#F2F1ED]">
            INVALID INVITE LINK
          </h1>
          <p className="mt-2 text-sm text-[#91918E]">
            This challenge link is invalid or has been removed.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded border border-[#2E302C] bg-[#222420] px-4 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase hover:border-[#FF5500]"
          >
            RETURN HOME
          </Link>
        </div>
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
  const formatLabel =
    invitee.mode === "time" ? `${invitee.amount}S` : `${invitee.amount} WORDS`;

  return (
    <>
      <ContestantHeader
        token={token}
        title={invitee.title}
        displayName={invitee.displayName}
        format={formatLabel}
        activeTab="overview"
      />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-2xl rounded border border-[#2E302C] bg-[#1E201D] p-6 sm:p-8">
          <div className="border-b border-[#2E302C] pb-5">
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              CHALLENGE BRIEFING
            </div>
            <h1 className="mt-1 font-display text-3xl tracking-wide text-[#F2F1ED]">
              {invitee.title}
            </h1>
          </div>

          <div className="my-6 grid grid-cols-3 border border-[#2E302C] bg-[#222420]">
            <div className="border-r border-[#2E302C] p-4">
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                FORMAT
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#F2F1ED] tabular-nums">
                {formatLabel}
              </div>
            </div>

            <div className="border-r border-[#2E302C] p-4">
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                ATTEMPTS LEFT
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#FF5500] tabular-nums">
                {attemptsRemaining} / {invitee.maxAttempts}
              </div>
            </div>

            <div className="p-4">
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                DEADLINE
              </div>
              <div className="mt-1 font-mono text-xs font-medium text-[#F2F1ED] tabular-nums">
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
      </main>
    </>
  );
}

export default function ChallengeLandingPage({ params }: ChallengeLandingProps) {
  return (
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <Suspense
        fallback={
          <div className="p-10 font-mono text-xs text-[#91918E] uppercase">
            LOADING CHALLENGE...
          </div>
        }
      >
        <ChallengeLandingContent params={params} />
      </Suspense>
    </div>
  );
}
