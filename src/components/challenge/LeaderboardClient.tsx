"use client";

import { useCallback, useEffect, useState } from "react";

export interface PublicLeaderboardRow {
  rank: number;
  displayName: string;
  wpm: number;
  accuracy: number;
  isCurrentInvitee: boolean;
}

interface LeaderboardClientProps {
  token: string;
  initialEntries: PublicLeaderboardRow[];
  initialUpdatedAt: string;
}

export function LeaderboardClient({
  token,
  initialEntries,
  initialUpdatedAt,
}: LeaderboardClientProps) {
  const [entries, setEntries] = useState<PublicLeaderboardRow[]>(initialEntries);
  const [updatedAt, setUpdatedAt] = useState<string>(initialUpdatedAt);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeaderboard = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/challenges/${encodeURIComponent(token)}/leaderboard`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        entries?: PublicLeaderboardRow[];
        updatedAt?: string;
      };
      if (data.entries) setEntries(data.entries);
      if (data.updatedAt) setUpdatedAt(data.updatedAt);
    } catch {
      // Ignore transient network failures during polling
    } finally {
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void fetchLeaderboard();
    }, 10_000);

    return () => window.clearInterval(interval);
  }, [fetchLeaderboard]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <span>
          Auto-updates every 10s · Last updated{" "}
          {new Date(updatedAt).toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </span>
        <button
          type="button"
          onClick={() => void fetchLeaderboard()}
          disabled={refreshing}
          className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1 font-medium text-zinc-200 transition-colors hover:bg-zinc-800 disabled:opacity-60"
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60">
        {entries.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-zinc-400">
            No verified runs on the leaderboard yet. Be the first!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-6 py-3.5 font-medium">Rank</th>
                  <th className="px-6 py-3.5 font-medium">Participant</th>
                  <th className="px-6 py-3.5 font-medium">WPM</th>
                  <th className="px-6 py-3.5 font-medium">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {entries.map((entry, idx) => (
                  <tr
                    key={`${entry.rank}-${entry.displayName}-${idx}`}
                    className={
                      entry.isCurrentInvitee
                        ? "bg-amber-400/10"
                        : "hover:bg-zinc-800/30"
                    }
                  >
                    <td className="px-6 py-3.5 font-mono font-bold text-amber-400">
                      #{entry.rank}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-white">
                      {entry.displayName}
                      {entry.isCurrentInvitee && (
                        <span className="ml-2 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          You
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-semibold text-zinc-100">
                      {entry.wpm}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-emerald-400">
                      {entry.accuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
