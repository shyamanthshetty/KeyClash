"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import {
  getRecentChallengesServerSnapshot,
  getRecentChallengesSnapshot,
  subscribeRecentChallenges,
} from "@/lib/recent-challenges";

function extractToken(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/\/c\/([a-zA-Z0-9_-]+)/);
  if (match?.[1]) return match[1];

  // Raw token fallback (alphanumeric/hex/uuid)
  const clean = trimmed.replace(/[^a-zA-Z0-9_-]/g, "");
  return clean.length >= 6 ? clean : null;
}

export function LandingClient() {
  const router = useRouter();
  const [inviteInput, setInviteInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recentChallenges = useSyncExternalStore(
    subscribeRecentChallenges,
    getRecentChallengesSnapshot,
    getRecentChallengesServerSnapshot
  );

  function handleJoin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = extractToken(inviteInput);
    if (!token) {
      setError("ENTER A VALID INVITE LINK OR TOKEN CODE.");
      return;
    }
    setError(null);
    router.push(`/c/${encodeURIComponent(token)}`);
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Hero + Invite Entry Panel */}
      <section className="grid border border-[#2E302C] bg-[#1E201D] md:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 border-b border-[#2E302C] p-6 sm:p-8 md:col-span-7 md:border-r md:border-b-0">
          <div className="flex flex-col gap-4">
            <div className="inline-flex w-fit items-center gap-2 border border-[#2E302C] bg-[#222420] px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#2EE59D]" />
              INVITE-ONLY TYPING ARENA
            </div>

            <h1 className="font-display text-4xl leading-tight tracking-wide text-[#F2F1ED] sm:text-5xl">
              SAME PROMPT.
              <br />
              FAIR ATTEMPTS.
              <br />
              LIVE RANK.
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-[#91918E]">
              Every contestant types the exact same deterministic word sequence under
              atomic attempt limits, server-replayed keystroke scoring, and live
              leaderboard ranking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/dev/typing"
              className="inline-flex items-center gap-2 rounded border border-[#464744] bg-[#222420] px-4 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500] hover:text-[#FF5500]"
            >
              TRY PRACTICE MODE →
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 bg-[#222420] p-6 sm:p-8 md:col-span-5">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              CONTESTANT ENTRY
            </div>
            <h2 className="mt-2 font-display text-2xl tracking-wide text-[#F2F1ED]">
              JOIN A CHALLENGE
            </h2>
            <p className="mt-1 text-xs text-[#91918E]">
              Paste your unique <code className="text-[#F2F1ED]">/c/token</code> link or
              token code to open your run terminal.
            </p>
          </div>

          <form onSubmit={handleJoin} className="flex flex-col gap-3">
            {error && (
              <div className="rounded border border-[#FF3B30]/50 bg-[#FF3B30]/10 px-3 py-2 font-mono text-[11px] tracking-[0.06em] text-[#FF3B30] uppercase">
                {error}
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                INVITE LINK OR TOKEN
              </span>
              <input
                type="text"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="Paste /c/token or code..."
                className="rounded border border-[#2E302C] bg-[#191A18] px-3.5 py-2.5 font-mono text-sm text-[#F2F1ED] placeholder-[#91918E]/60 outline-none transition-colors duration-80 focus:border-[#FF5500]"
              />
            </label>

            <button
              type="submit"
              className="mt-1 rounded bg-[#FF5500] px-4 py-2.5 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#ff6a1f]"
            >
              OPEN CHALLENGE
            </button>
          </form>
        </div>
      </section>

      {/* Returning Contestant Recent Challenges */}
      {recentChallenges.length > 0 && (
        <section className="border border-[#2E302C] bg-[#1E201D]">
          <div className="flex items-center justify-between border-b border-[#2E302C] px-5 py-3">
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              YOUR RECENT CHALLENGES
            </span>
            <span className="font-mono text-[11px] text-[#91918E] tabular-nums">
              {recentChallenges.length} SAVED
            </span>
          </div>
          <div className="divide-y divide-[#2E302C]">
            {recentChallenges.map((item) => (
              <div
                key={item.token}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors duration-80 hover:bg-[#222420]"
              >
                <div>
                  <div className="text-sm font-semibold text-[#F2F1ED]">
                    {item.title}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-[#91918E]">
                    {item.displayName} · {item.format}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase">
                  <Link
                    href={`/c/${item.token}`}
                    className="rounded border border-[#2E302C] bg-[#222420] px-3 py-1.5 text-[#F2F1ED] hover:border-[#FF5500]"
                  >
                    OVERVIEW
                  </Link>
                  <Link
                    href={`/c/${item.token}/results`}
                    className="rounded border border-[#2E302C] bg-[#222420] px-3 py-1.5 text-[#91918E] hover:text-[#F2F1ED]"
                  >
                    RESULTS
                  </Link>
                  <Link
                    href={`/c/${item.token}/leaderboard`}
                    className="rounded border border-[#2E302C] bg-[#222420] px-3 py-1.5 text-[#FF5500] hover:border-[#FF5500]"
                  >
                    LEADERBOARD
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3-Column How It Works */}
      <section className="grid border border-[#2E302C] bg-[#1E201D] md:grid-cols-3">
        <div className="border-b border-[#2E302C] p-6 md:border-r md:border-b-0">
          <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase">
            01 / INVITE LINK
          </div>
          <h3 className="mt-2 text-base font-semibold text-[#F2F1ED]">
            Lock Your Handle
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#91918E]">
            Open your personal invite link, confirm your display name, and review the
            format and deadline before starting.
          </p>
        </div>

        <div className="border-b border-[#2E302C] p-6 md:border-r md:border-b-0">
          <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase">
            02 / SEEDED PROMPT
          </div>
          <h3 className="mt-2 text-base font-semibold text-[#F2F1ED]">
            Compete Fairly
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#91918E]">
            All participants receive the exact same seeded word stream with atomic
            attempt limits enforced in PostgreSQL.
          </p>
        </div>

        <div className="p-6">
          <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase">
            03 / VERIFIED RANK
          </div>
          <h3 className="mt-2 text-base font-semibold text-[#F2F1ED]">
            Live Leaderboard
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#91918E]">
            Keystrokes are replayed server-side for WPM, accuracy, and anomaly checks
            before updating the live standings.
          </p>
        </div>
      </section>
    </div>
  );
}
