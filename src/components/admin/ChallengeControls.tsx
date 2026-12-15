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
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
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
          className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
            status === "active"
              ? "border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
          }`}
        >
          {toggling
            ? "Updating..."
            : status === "active"
              ? "Close Challenge"
              : "Reopen Challenge"}
        </button>
      </div>

      <form action={extendFormAction} className="flex flex-wrap items-center gap-2">
        <input
          type="datetime-local"
          required
          value={localDeadline}
          onChange={(e) => setLocalDeadline(e.target.value)}
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100 outline-none focus:border-amber-400"
        />
        <input type="hidden" name="deadline" value={isoDeadline} />
        <button
          type="submit"
          disabled={extending}
          className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-1.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-700 disabled:opacity-60"
        >
          {extending ? "Saving..." : "Update Deadline"}
        </button>
        {extendState.error && (
          <span className="text-xs text-red-400">{extendState.error}</span>
        )}
        {extendState.success && !extendState.error && (
          <span className="text-xs text-emerald-400">Deadline updated</span>
        )}
      </form>
    </div>
  );
}
