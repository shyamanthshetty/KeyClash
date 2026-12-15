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
        <div className="rounded border border-[#FF3B30]/50 bg-[#FF3B30]/10 px-4 py-3 font-mono text-xs text-[#FF3B30]">
          {state.error}
        </div>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
          CHALLENGE TITLE
        </span>
        <input
          name="title"
          type="text"
          required
          minLength={3}
          maxLength={120}
          placeholder="e.g. Friday Engineering Sprint"
          className="rounded border border-[#2E302C] bg-[#191A18] px-3.5 py-2.5 text-sm text-[#F2F1ED] placeholder-[#91918E]/50 outline-none transition-colors duration-80 focus:border-[#FF5500]"
        />
        {state.fieldErrors?.title?.[0] && (
          <span className="font-mono text-xs text-[#FF3B30]">
            {state.fieldErrors.title[0]}
          </span>
        )}
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
            MODE
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleModeChange("time")}
              className={`rounded border px-3 py-2.5 font-mono text-xs font-semibold tracking-[0.06em] uppercase transition-colors duration-80 ${
                mode === "time"
                  ? "border-[#FF5500] bg-[#FF5500] text-[#191A18]"
                  : "border-[#2E302C] bg-[#191A18] text-[#91918E] hover:text-[#F2F1ED]"
              }`}
            >
              TIME (SEC)
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("words")}
              className={`rounded border px-3 py-2.5 font-mono text-xs font-semibold tracking-[0.06em] uppercase transition-colors duration-80 ${
                mode === "words"
                  ? "border-[#FF5500] bg-[#FF5500] text-[#191A18]"
                  : "border-[#2E302C] bg-[#191A18] text-[#91918E] hover:text-[#F2F1ED]"
              }`}
            >
              WORDS (COUNT)
            </button>
          </div>
          <input type="hidden" name="mode" value={mode} />
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
            {mode === "time" ? "DURATION (15–300 SEC)" : "WORD COUNT (10–200 WORDS)"}
          </span>
          <input
            name="amount"
            type="number"
            required
            min={mode === "time" ? 15 : 10}
            max={mode === "time" ? 300 : 200}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded border border-[#2E302C] bg-[#191A18] px-3.5 py-2.5 font-mono text-sm text-[#F2F1ED] tabular-nums outline-none transition-colors duration-80 focus:border-[#FF5500]"
          />
          {state.fieldErrors?.amount?.[0] && (
            <span className="font-mono text-xs text-[#FF3B30]">
              {state.fieldErrors.amount[0]}
            </span>
          )}
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
            DEADLINE
          </span>
          <input
            type="datetime-local"
            required
            value={localDeadline}
            onChange={(e) => setLocalDeadline(e.target.value)}
            className="rounded border border-[#2E302C] bg-[#191A18] px-3.5 py-2.5 font-mono text-sm text-[#F2F1ED] outline-none transition-colors duration-80 focus:border-[#FF5500]"
          />
          <input type="hidden" name="deadline" value={isoDeadline} />
          {state.fieldErrors?.deadline?.[0] && (
            <span className="font-mono text-xs text-[#FF3B30]">
              {state.fieldErrors.deadline[0]}
            </span>
          )}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
            MAX ATTEMPTS (1–10)
          </span>
          <input
            name="maxAttempts"
            type="number"
            required
            min={1}
            max={10}
            defaultValue={3}
            className="rounded border border-[#2E302C] bg-[#191A18] px-3.5 py-2.5 font-mono text-sm text-[#F2F1ED] tabular-nums outline-none transition-colors duration-80 focus:border-[#FF5500]"
          />
          {state.fieldErrors?.maxAttempts?.[0] && (
            <span className="font-mono text-xs text-[#FF3B30]">
              {state.fieldErrors.maxAttempts[0]}
            </span>
          )}
        </label>
      </div>

      <div className="mt-2 flex items-center justify-end gap-3 border-t border-[#2E302C] pt-5">
        <Link
          href="/admin"
          className="rounded border border-[#2E302C] bg-[#222420] px-4 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-[#91918E] uppercase transition-colors duration-80 hover:text-[#F2F1ED]"
        >
          CANCEL
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-[#FF5500] px-5 py-2 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#ff6a1f] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "CREATING..." : "CREATE CHALLENGE"}
        </button>
      </div>
    </form>
  );
}
