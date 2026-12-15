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
      <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] tracking-[0.08em] text-[#91918E] uppercase tabular-nums">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#2EE59D]" />
          LIVE POLLING 10S · UPDATED{" "}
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
          className="rounded border border-[#2E302C] bg-[#222420] px-3 py-1 font-mono text-[11px] font-semibold text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500] disabled:opacity-60"
        >
          {refreshing ? "SYNCING..." : "REFRESH"}
        </button>
      </div>

      <section className="overflow-hidden border border-[#2E302C] bg-[#1E201D]">
        {entries.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-[#91918E]">
            No verified runs on the leaderboard yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#2E302C] bg-[#222420] font-mono text-[11px] tracking-[0.1em] text-[#91918E] uppercase">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">Rank</th>
                  <th className="px-6 py-3.5 font-semibold">Participant</th>
                  <th className="px-6 py-3.5 font-semibold">WPM</th>
                  <th className="px-6 py-3.5 font-semibold">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2E302C]">
                {entries.map((entry, idx) => (
                  <tr
                    key={`${entry.rank}-${entry.displayName}-${idx}`}
                    className={
                      entry.isCurrentInvitee
                        ? "bg-[#FF5500]/10"
                        : "hover:bg-[#222420]"
                    }
                  >
                    <td className="px-6 py-3.5 font-mono font-bold text-[#FF5500] tabular-nums">
                      #{String(entry.rank).padStart(2, "0")}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-[#F2F1ED]">
                      {entry.displayName}
                      {entry.isCurrentInvitee && (
                        <span className="ml-2 rounded border border-[#FF5500]/40 bg-[#FF5500]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF5500] uppercase">
                          YOU
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-bold text-[#F2F1ED] tabular-nums">
                      {entry.wpm}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[#2EE59D] tabular-nums">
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
