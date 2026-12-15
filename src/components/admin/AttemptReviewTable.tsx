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
    <section className="overflow-hidden border border-[#2E302C] bg-[#1E201D]">
      <div className="border-b border-[#2E302C] px-6 py-4">
        <h2 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
          ATTEMPT DRILL-DOWN ({attempts.length})
        </h2>
        <p className="mt-1 text-xs text-[#91918E]">
          Flagged runs are excluded from the leaderboard until approved by an admin.
        </p>
      </div>

      {attempts.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-[#91918E]">
          No attempts recorded yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#2E302C] bg-[#222420] font-mono text-[11px] tracking-[0.1em] text-[#91918E] uppercase">
              <tr>
                <th className="px-6 py-3 font-semibold">Participant</th>
                <th className="px-6 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold">WPM / Raw</th>
                <th className="px-6 py-3 font-semibold">Accuracy</th>
                <th className="px-6 py-3 font-semibold">Flags</th>
                <th className="px-6 py-3 font-semibold">Events</th>
                <th className="px-6 py-3 text-right font-semibold">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E302C]">
              {attempts.map((a) => (
                <tr key={a.id} className="hover:bg-[#222420]">
                  <td className="px-6 py-3.5 font-medium text-[#F2F1ED]">
                    {a.displayName}
                    <div className="font-mono text-[11px] text-[#91918E] tabular-nums">
                      {new Date(a.startedAtIso).toLocaleString("en-US", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-3.5 font-mono text-[11px] uppercase">
                    {a.status !== "completed" ? (
                      <span className="rounded border border-[#2E302C] bg-[#222420] px-2 py-0.5 text-[#91918E]">
                        {a.status}
                      </span>
                    ) : a.flagged ? (
                      <span className="rounded border border-[#FF3B30]/40 bg-[#FF3B30]/10 px-2 py-0.5 text-[#FF3B30]">
                        FLAGGED
                      </span>
                    ) : (
                      <span className="rounded border border-[#2EE59D]/40 bg-[#2EE59D]/10 px-2 py-0.5 text-[#2EE59D]">
                        VERIFIED
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-[#F2F1ED] tabular-nums">
                    {a.wpm ?? "—"}{" "}
                    <span className="text-[#91918E]">/ {a.rawWpm ?? "—"}</span>
                  </td>
                  <td className="px-6 py-3.5 font-mono text-[#2EE59D] tabular-nums">
                    {a.accuracy !== null ? `${a.accuracy}%` : "—"}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-[#FF3B30]">
                    {a.flagReasons.length > 0 ? a.flagReasons.join(", ") : "—"}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-[#91918E] tabular-nums">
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
                            className="rounded border border-[#2EE59D]/40 bg-[#2EE59D]/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#2EE59D] uppercase hover:bg-[#2EE59D]/20 disabled:opacity-60"
                          >
                            APPROVE
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => handleReview(a.id, false)}
                            className="rounded border border-[#FF3B30]/40 bg-[#FF3B30]/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#FF3B30] uppercase hover:bg-[#FF3B30]/20 disabled:opacity-60"
                          >
                            DISQUALIFY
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
