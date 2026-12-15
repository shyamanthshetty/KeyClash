"use client";

import { useActionState, useState, useTransition } from "react";
import {
  extendDeadlineAction,
  toggleChallengeStatusAction,
  type ExtendDeadlineState,
} from "@/app/admin/challenges/[id]/actions";

interface ChallengeControlsProps {
  challengeId: string;
  status: "active" | "closed";
  currentDeadlineIso: string;
}

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const initialExtendState: ExtendDeadlineState = {};

export function ChallengeControls({
  challengeId,
  status,
  currentDeadlineIso,
}: ChallengeControlsProps) {
  const [toggling, startToggle] = useTransition();
  const boundExtend = extendDeadlineAction.bind(null, challengeId);
  const [extendState, extendFormAction, extending] = useActionState(
    boundExtend,
    initialExtendState
  );

  const [localDeadline, setLocalDeadline] = useState(() =>
    toLocalDateTimeInput(currentDeadlineIso)
  );
  const isoDeadline = localDeadline ? new Date(localDeadline).toISOString() : "";

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-[#2E302C] bg-[#1E201D] p-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={toggling}
          onClick={() =>
            startToggle(async () => {
              await toggleChallengeStatusAction(
                challengeId,
                status === "active" ? "closed" : "active"
              );
            })
          }
          className={`rounded border px-4 py-2 font-mono text-xs font-semibold tracking-[0.08em] uppercase transition-colors duration-80 disabled:opacity-60 ${
            status === "active"
              ? "border-[#FF3B30]/50 bg-[#FF3B30]/10 text-[#FF3B30] hover:bg-[#FF3B30]/20"
              : "border-[#2EE59D]/50 bg-[#2EE59D]/10 text-[#2EE59D] hover:bg-[#2EE59D]/20"
          }`}
        >
          {toggling
            ? "UPDATING..."
            : status === "active"
              ? "CLOSE CHALLENGE"
              : "REOPEN CHALLENGE"}
        </button>
      </div>

      <form action={extendFormAction} className="flex flex-wrap items-center gap-2">
        <input
          type="datetime-local"
          required
          value={localDeadline}
          onChange={(e) => setLocalDeadline(e.target.value)}
          className="rounded border border-[#2E302C] bg-[#191A18] px-3 py-1.5 font-mono text-xs text-[#F2F1ED] outline-none focus:border-[#FF5500]"
        />
        <input type="hidden" name="deadline" value={isoDeadline} />
        <button
          type="submit"
          disabled={extending}
          className="rounded border border-[#2E302C] bg-[#222420] px-3.5 py-1.5 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500] disabled:opacity-60"
        >
          {extending ? "SAVING..." : "UPDATE DEADLINE"}
        </button>
        {extendState.error && (
          <span className="font-mono text-xs text-[#FF3B30]">{extendState.error}</span>
        )}
        {extendState.success && !extendState.error && (
          <span className="font-mono text-xs text-[#2EE59D]">DEADLINE UPDATED</span>
        )}
      </form>
    </div>
  );
}
