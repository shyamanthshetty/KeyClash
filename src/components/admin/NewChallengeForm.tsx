"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  createChallengeAction,
  type CreateChallengeState,
} from "@/app/admin/challenges/new/actions";

function getDefaultLocalDeadline(): string {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const initialState: CreateChallengeState = {};

export function NewChallengeForm() {
  const [state, formAction, pending] = useActionState(createChallengeAction, initialState);
  const [mode, setMode] = useState<"time" | "words">("time");
  const [amount, setAmount] = useState<string>("60");
  const [localDeadline, setLocalDeadline] = useState<string>(getDefaultLocalDeadline);

  const isoDeadline = localDeadline ? new Date(localDeadline).toISOString() : "";

  function handleModeChange(nextMode: "time" | "words") {
    setMode(nextMode);
    setAmount(nextMode === "time" ? "60" : "50");
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {state.error}
        </div>
      )}

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-zinc-200">Challenge Title</span>
        <input
          name="title"
          type="text"
          required
          minLength={3}
          maxLength={120}
          placeholder="e.g. Friday Engineering Sprint"
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-zinc-100 placeholder-zinc-500 outline-none focus:border-amber-400"
        />
        {state.fieldErrors?.title?.[0] && (
          <span className="text-xs text-red-400">{state.fieldErrors.title[0]}</span>
        )}
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-zinc-200">Mode</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleModeChange("time")}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                mode === "time"
                  ? "border-amber-400 bg-amber-400/15 text-amber-300"
                  : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Time (seconds)
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("words")}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                mode === "words"
                  ? "border-amber-400 bg-amber-400/15 text-amber-300"
                  : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Words (count)
            </button>
          </div>
          <input type="hidden" name="mode" value={mode} />
        </div>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-zinc-200">
            {mode === "time" ? "Duration (15–300 seconds)" : "Word Count (10–200 words)"}
          </span>
          <input
            name="amount"
            type="number"
            required
            min={mode === "time" ? 15 : 10}
            max={mode === "time" ? 300 : 200}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-zinc-100 outline-none focus:border-amber-400"
          />
          {state.fieldErrors?.amount?.[0] && (
            <span className="text-xs text-red-400">{state.fieldErrors.amount[0]}</span>
          )}
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-zinc-200">Deadline</span>
          <input
            type="datetime-local"
            required
            value={localDeadline}
            onChange={(e) => setLocalDeadline(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-zinc-100 outline-none focus:border-amber-400"
          />
          <input type="hidden" name="deadline" value={isoDeadline} />
          {state.fieldErrors?.deadline?.[0] && (
            <span className="text-xs text-red-400">{state.fieldErrors.deadline[0]}</span>
          )}
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-zinc-200">Max Attempts (1–10)</span>
          <input
            name="maxAttempts"
            type="number"
            required
            min={1}
            max={10}
            defaultValue={3}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-zinc-100 outline-none focus:border-amber-400"
          />
          {state.fieldErrors?.maxAttempts?.[0] && (
            <span className="text-xs text-red-400">{state.fieldErrors.maxAttempts[0]}</span>
          )}
        </label>
      </div>

      <div className="mt-2 flex items-center justify-end gap-3 border-t border-zinc-800 pt-5">
        <Link
          href="/admin"
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-amber-400 px-5 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Creating..." : "Create Challenge"}
        </button>
      </div>
    </form>
  );
}
