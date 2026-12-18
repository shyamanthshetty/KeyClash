import Link from "next/link";
import { Suspense } from "react";
import { ContestantHeader } from "@/components/challenge/ContestantHeader";
import { InviteeLandingClient } from "@/components/challenge/InviteeLandingClient";
import { LoadingPanel } from "@/components/ui/LoadingPanel";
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
          <h1 className="mt-2 font-headline text-[28px] tracking-wide text-[#F2F1ED] uppercase">
            INVALID INVITE LINK
          </h1>
          <p className="mt-2 text-sm text-[#91918E]">
            This challenge link is invalid or has been removed.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded border border-[#2E302C] bg-[#222420] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#F2F1ED] uppercase hover:border-[#FF5500]"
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 py-10 sm:px-8">
        <div className="w-full max-w-2xl rounded border border-[#2E302C] bg-[#1E201D] p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-[#2E302C] pb-4">
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase">
                CHALLENGE SPEC SHEET
              </div>
              <h1 className="mt-1 font-headline text-[28px] leading-[34px] tracking-wide text-[#F2F1ED] uppercase">
                {invitee.title}
              </h1>
            </div>
            <span
              className={`font-mono text-[11px] font-semibold tracking-[0.1em] uppercase ${
                canStart ? "text-[#2EE59D]" : "text-[#FF3B30]"
              }`}
            >
              {canStart ? "OPEN" : "LOCKED"}
            </span>
          </div>

          <dl className="my-6 flex flex-col divide-y divide-[#2E302C] border-y border-[#2E302C]">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                MODE
              </dt>
              <dd className="font-mono text-xs font-medium text-[#F2F1ED] uppercase tabular-nums">
                {formatLabel} {"//"} BEST OF {invitee.maxAttempts}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                DEADLINE
              </dt>
              <dd className="font-mono text-xs font-medium text-[#F2F1ED] tabular-nums">
                {invitee.deadline.toLocaleString("en-US", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                ATTEMPTS LEFT
              </dt>
              <dd className="flex items-center gap-3">
                <span className="flex items-center gap-1" aria-hidden="true">
                  {Array.from({ length: invitee.maxAttempts }).map((_, i) => {
                    const used = i < invitee.attemptsUsed;
                    return (
                      <span
                        key={i}
                        className={`h-1.5 w-3 rounded-xs ${
                          used ? "bg-[#91918E]" : "bg-[#FF5500]"
                        }`}
                      />
                    );
                  })}
                </span>
                <span className="font-mono text-xs font-bold text-[#F2F1ED] tabular-nums">
                  {String(attemptsRemaining).padStart(2, "0")} OF{" "}
                  {String(invitee.maxAttempts).padStart(2, "0")}
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                CORPUS
              </dt>
              <dd className="font-mono text-xs font-medium text-[#F2F1ED]">
                ENGLISH COMMON {"//"} SEEDED
              </dd>
            </div>
          </dl>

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
      <Suspense fallback={<LoadingPanel label="LOADING CHALLENGE..." />}>
        <ChallengeLandingContent params={params} />
      </Suspense>
    </div>
  );
}
