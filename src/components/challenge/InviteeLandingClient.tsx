"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {blockedReason}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-zinc-200">
          Display Name {nameLocked ? "(Locked)" : "(Confirm before starting)"}
        </span>
        <input
          type="text"
          required
          minLength={1}
          maxLength={60}
          disabled={nameLocked || !canStart}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-zinc-100 outline-none focus:border-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
        />
        {!nameLocked && canStart && (
          <span className="text-xs text-zinc-500">
            Your display name will lock once you start your first attempt.
          </span>
        )}
      </label>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        {canStart ? (
          <button
            type="submit"
            disabled={starting}
            className="rounded-lg bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:opacity-60"
          >
            {starting
              ? "Starting..."
              : `Start Attempt (${attemptsRemaining} left)`}
          </button>
        ) : (
          <Link
            href={`/c/${token}/results`}
            className="rounded-lg bg-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-700"
          >
            View Your Results
          </Link>
        )}
      </div>

      <p className="text-xs text-zinc-500">
        Note: Starting an attempt immediately counts toward your limit. Refreshing or
        leaving mid-test will consume the attempt.
      </p>
    </form>
  );
}
