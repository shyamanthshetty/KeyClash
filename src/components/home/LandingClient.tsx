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
    <div className="flex flex-col gap-12">
      {/* Hero & Token Gate */}
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-[#FF5500]" />
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase">
              INVITE-ONLY TYPING ARENA
            </span>
          </div>

          <h1 className="font-display text-[32px] leading-[1.2] font-bold tracking-[-0.5px] text-[#F2F1ED] sm:text-[40px] sm:leading-[48px]">
            Same Prompt. Fair Attempts. Live Rank.
          </h1>

          <p className="max-w-prose text-sm leading-[22px] text-[#91918E]">
            A calibrated competitive typing instrument where invited participants run
            deterministic prompts under strict attempt limits and verified keystroke
            scoring.
          </p>
        </div>

        {/* Right: Token Gate Card */}
        <div className="flex flex-col gap-6 rounded border border-[#2E302C] bg-[#1E201D] p-8 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#2E302C] pb-2.5">
            <h2 className="text-base font-semibold text-[#F2F1ED]">Join a Challenge</h2>
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              TOKEN GATE
            </span>
          </div>

          <form onSubmit={handleJoin} className="flex flex-col gap-4">
            {error && (
              <div className="rounded border border-[#FF3B30]/50 bg-[#FF3B30]/10 px-3 py-2 font-mono text-[11px] tracking-[0.06em] text-[#FF3B30] uppercase">
                {error}
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                INVITE LINK OR CODE
              </span>
              <input
                type="text"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="Paste invite link or token code..."
                className="w-full rounded border border-[#2E302C] bg-[#191A18] px-4 py-2.5 font-mono text-xs text-[#F2F1ED] placeholder:text-[#91918E]/70 focus:border-[#FF5500] focus:ring-1 focus:ring-[#FF5500] focus:outline-none"
              />
            </label>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded border border-[#FF5500] bg-[#FF5500] px-6 py-2.5 font-mono text-[11px] font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:border-[#E9E6DF] hover:bg-[#E9E6DF]"
            >
              <span>START TEST</span>
              <span aria-hidden="true">→</span>
            </button>
          </form>

          <div className="flex items-center justify-between gap-4 border-t border-[#2E302C] pt-3">
            <span className="text-xs text-[#91918E]">No invite token yet?</span>
            <Link
              href="/dev/typing"
              className="inline-flex items-center gap-1.5 rounded border border-[#2E302C] bg-[#222420] px-4 py-1.5 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#464744] hover:bg-[#2A2C27]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#2EE59D]" />
              <span>PRACTICE</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Recent Challenges Strip */}
      {recentChallenges.length > 0 && (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              YOUR RECENT CHALLENGES
            </h2>
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
              {recentChallenges.length} SAVED SESSION
              {recentChallenges.length === 1 ? "" : "S"}
            </span>
          </div>

          <div className="divide-y divide-[#2E302C] rounded border border-[#2E302C] bg-[#1E201D]">
            {recentChallenges.map((item) => (
              <div
                key={item.token}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors duration-80 hover:bg-[#222420]"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#2EE59D]" />
                  <span className="text-sm font-medium text-[#F2F1ED]">
                    {item.title}
                  </span>
                  <span className="h-3.5 w-px bg-[#2E302C]" />
                  <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
                    {item.format}
                  </span>
                  <span className="hidden font-mono text-[11px] text-[#91918E] sm:inline">
                    · {item.displayName}
                  </span>
                </div>

                <div className="flex items-center gap-4 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase">
                  <Link
                    href={`/c/${item.token}`}
                    className="text-[#91918E] transition-colors duration-80 hover:text-[#F2F1ED]"
                  >
                    OVERVIEW
                  </Link>
                  <Link
                    href={`/c/${item.token}/results`}
                    className="text-[#91918E] transition-colors duration-80 hover:text-[#F2F1ED]"
                  >
                    RESULTS
                  </Link>
                  <Link
                    href={`/c/${item.token}/leaderboard`}
                    className="text-[#FF5500] transition-colors duration-80 hover:text-[#F2F1ED]"
                  >
                    LEADERBOARD
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* How It Works */}
      <section className="flex flex-col gap-2">
        <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
          HOW IT WORKS
        </h2>

        <div className="grid grid-cols-1 divide-y divide-[#2E302C] rounded border border-[#2E302C] bg-[#1E201D] md:grid-cols-3 md:divide-x md:divide-y-0">
          <article className="flex flex-col gap-2 p-6">
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase tabular-nums">
              01 / INVITE LINK
            </span>
            <p className="text-sm leading-[22px] text-[#F2F1ED]">
              Open your unique link and lock in your display name before starting.
            </p>
          </article>

          <article className="flex flex-col gap-2 p-6">
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase tabular-nums">
              02 / SEEDED PROMPT
            </span>
            <p className="text-sm leading-[22px] text-[#F2F1ED]">
              Every participant runs the exact same deterministic word stream with atomic
              attempt limits.
            </p>
          </article>

          <article className="flex flex-col gap-2 p-6">
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#FF5500] uppercase tabular-nums">
              03 / VERIFIED RANK
            </span>
            <p className="text-sm leading-[22px] text-[#F2F1ED]">
              Server-replayed keystroke scoring filters anomalies and updates the live
              leaderboard.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
