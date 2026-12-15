"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

interface InviteeLandingClientProps {
  token: string;
  initialDisplayName: string;
  nameLocked: boolean;
  attemptsRemaining: number;
  canStart: boolean;
  blockedReason: string | null;
}

export function InviteeLandingClient({
  token,
  initialDisplayName,
  nameLocked,
  attemptsRemaining,
  canStart,
  blockedReason,
}: InviteeLandingClientProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart(e: FormEvent) {
    e.preventDefault();
    if (!canStart || starting) return;

    setError(null);
    setStarting(true);

    try {
      const res = await fetch("/api/attempts/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          ...(nameLocked ? {} : { displayName: displayName.trim() }),
        }),
      });

      const data = (await res.json()) as { attemptId?: string; error?: string };
      if (!res.ok || !data.attemptId) {
        setError(data.error ?? "Unable to start attempt.");
        setStarting(false);
        return;
      }

      router.push(`/c/${token}/test?attemptId=${encodeURIComponent(data.attemptId)}`);
    } catch {
      setError("Network error while starting attempt.");
      setStarting(false);
    }
  }

  return (
    <form onSubmit={handleStart} className="flex flex-col gap-5">
      {blockedReason && (
        <div className="rounded border border-[#FF5500]/40 bg-[#FF5500]/10 px-4 py-3 font-mono text-xs text-[#FF5500]">
          {blockedReason}
        </div>
      )}

      {error && (
        <div className="rounded border border-[#FF3B30]/50 bg-[#FF3B30]/10 px-4 py-3 font-mono text-xs text-[#FF3B30]">
          {error}
        </div>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
          DISPLAY HANDLE {nameLocked ? "· LOCKED" : "· CONFIRM BEFORE START"}
        </span>
        <input
          type="text"
          required
          minLength={1}
          maxLength={60}
          disabled={nameLocked || !canStart}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="rounded border border-[#2E302C] bg-[#191A18] px-3.5 py-2.5 font-mono text-sm text-[#F2F1ED] outline-none transition-colors duration-80 focus:border-[#FF5500] disabled:cursor-not-allowed disabled:opacity-60"
        />
        {!nameLocked && canStart && (
          <span className="text-xs text-[#91918E]">
            Handle locks permanently once your first attempt begins.
          </span>
        )}
      </label>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        {canStart ? (
          <button
            type="submit"
            disabled={starting}
            className="rounded bg-[#FF5500] px-6 py-2.5 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#ff6a1f] disabled:opacity-60"
          >
            {starting
              ? "ALLOCATING RUN..."
              : `START RUN (${attemptsRemaining} LEFT)`}
          </button>
        ) : (
          <Link
            href={`/c/${token}/results`}
            className="rounded border border-[#464744] bg-[#222420] px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500]"
          >
            VIEW YOUR RESULTS
          </Link>
        )}

        <Link
          href={`/c/${token}/leaderboard`}
          className="rounded border border-[#2E302C] bg-[#222420] px-4 py-2.5 font-mono text-xs font-semibold tracking-[0.08em] text-[#91918E] uppercase transition-colors duration-80 hover:text-[#F2F1ED]"
        >
          VIEW LEADERBOARD
        </Link>
      </div>

      <p className="border-t border-[#2E302C] pt-4 font-mono text-[11px] text-[#91918E]">
        Starting an attempt immediately consumes 1 run. Refreshing or leaving mid-test
        burns the attempt.
      </p>
    </form>
  );
}
