"use client";

import { useTransition } from "react";
import { reviewAttemptAction } from "@/app/admin/challenges/[id]/actions";

export interface AdminAttemptRow {
  id: string;
  displayName: string;
  status: "started" | "completed" | "abandoned";
  wpm: number | null;
  rawWpm: number | null;
  accuracy: number | null;
  flagged: boolean;
  flagReasons: string[];
  reviewedByAdmin: boolean;
  startedAtIso: string;
  keystrokeCount: number;
}

interface AttemptReviewTableProps {
  challengeId: string;
  attempts: AdminAttemptRow[];
}

export function AttemptReviewTable({
  challengeId,
  attempts,
}: AttemptReviewTableProps) {
  const [pending, startTransition] = useTransition();

  function handleReview(attemptId: string, approve: boolean) {
    startTransition(async () => {
      await reviewAttemptAction(challengeId, attemptId, approve);
    });
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
      <div className="border-b border-zinc-800 px-6 py-4">
        <h2 className="text-base font-semibold text-white">
          Attempt Drill-Down ({attempts.length})
        </h2>
        <p className="text-xs text-zinc-400">
          Flagged runs are excluded from the leaderboard until approved by an admin.
        </p>
      </div>

      {attempts.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-zinc-400">
          No attempts recorded yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-6 py-3 font-medium">Participant</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">WPM / Raw</th>
                <th className="px-6 py-3 font-medium">Accuracy</th>
                <th className="px-6 py-3 font-medium">Flags</th>
                <th className="px-6 py-3 font-medium">Events</th>
                <th className="px-6 py-3 text-right font-medium">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {attempts.map((a) => (
                <tr key={a.id} className="hover:bg-zinc-800/30">
                  <td className="px-6 py-3.5 font-medium text-white">
                    {a.displayName}
                    <div className="text-xs font-normal text-zinc-500">
                      {new Date(a.startedAtIso).toLocaleString("en-US", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-3.5">
                    {a.status !== "completed" ? (
                      <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400">
                        {a.status}
                      </span>
                    ) : a.flagged ? (
                      <span className="rounded bg-red-500/15 px-2 py-0.5 text-xs text-red-300">
                        Flagged
                      </span>
                    ) : (
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">
                        Verified
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-zinc-200">
                    {a.wpm ?? "—"} <span className="text-zinc-500">/ {a.rawWpm ?? "—"}</span>
                  </td>
                  <td className="px-6 py-3.5 font-mono text-zinc-300">
                    {a.accuracy !== null ? `${a.accuracy}%` : "—"}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-red-300">
                    {a.flagReasons.length > 0 ? a.flagReasons.join(", ") : "—"}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-zinc-400">
                    {a.keystrokeCount}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    {a.status === "completed" && (
                      <div className="inline-flex gap-2">
                        {a.flagged ? (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => handleReview(a.id, true)}
                            className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-60"
                          >
                            Approve
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => handleReview(a.id, false)}
                            className="rounded-md border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-60"
                          >
                            Disqualify
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
