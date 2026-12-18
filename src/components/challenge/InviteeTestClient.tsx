"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ErrorTelemetryPanel } from "@/components/typing/ErrorTelemetryPanel";
import {
  TypingTest,
  type TypingTelemetrySummary,
} from "@/components/typing/TypingTest";
import type { KeystrokeEvent } from "@/lib/db/schema";
import type { ScoreResult } from "@/lib/scoring";

interface InviteeTestClientProps {
  token: string;
  attemptId: string;
  seed: string;
  mode: "time" | "words";
  amount: number;
  attemptNumber: number;
  maxAttempts: number;
}

type SubmissionPhase =
  | { stage: "typing" }
  | { stage: "verifying" }
  | {
      stage: "verified";
      wpm: number;
      rawWpm: number;
      accuracy: number;
      flagged: boolean;
      flagReasons: string[];
      attemptsRemaining: number;
      maxAttempts: number;
      telemetry: TypingTelemetrySummary;
    };

export function InviteeTestClient({
  token,
  attemptId,
  seed,
  mode,
  amount,
  attemptNumber,
  maxAttempts,
}: InviteeTestClientProps) {
  const [phase, setPhase] = useState<SubmissionPhase>({ stage: "typing" });
  const [error, setError] = useState<string | null>(null);

  const handleComplete = useCallback(
    async (
      keystrokes: KeystrokeEvent[],
      _preview: ScoreResult,
      telemetry: TypingTelemetrySummary
    ) => {
      setPhase({ stage: "verifying" });
      setError(null);

      try {
        const res = await fetch("/api/attempts/finish", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            attemptId,
            keystrokes,
          }),
        });

        const data = (await res.json()) as {
          wpm?: number;
          rawWpm?: number;
          accuracy?: number;
          flagged?: boolean;
          flagReasons?: string[];
          attemptsRemaining?: number;
          maxAttempts?: number;
          error?: string;
        };

        if (!res.ok) {
          setError(data.error ?? "Failed to save attempt.");
          setPhase({ stage: "typing" });
          return;
        }

        setPhase({
          stage: "verified",
          wpm: data.wpm ?? 0,
          rawWpm: data.rawWpm ?? 0,
          accuracy: data.accuracy ?? 0,
          flagged: Boolean(data.flagged),
          flagReasons: data.flagReasons ?? [],
          attemptsRemaining: data.attemptsRemaining ?? 0,
          maxAttempts: data.maxAttempts ?? 3,
          telemetry,
        });
      } catch {
        setError("Network error while saving your result.");
        setPhase({ stage: "typing" });
      }
    },
    [token, attemptId]
  );

  if (phase.stage === "verifying") {
    return (
      <div className="flex min-h-[16rem] flex-col items-center justify-center gap-4 rounded border border-[#2E302C] bg-[#1E201D] p-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded border border-[#2E302C] bg-[#222420]">
          <span className="h-3 w-3 animate-pulse rounded-full bg-[#FF5500]" />
        </div>
        <div>
          <div className="font-mono text-xs font-semibold tracking-[0.12em] text-[#FF5500] uppercase">
            VERIFYING RESULT...
          </div>
          <p className="mt-1 font-mono text-[11px] text-[#91918E]">
            Replaying keystrokes and checking timing telemetry
          </p>
        </div>
      </div>
    );
  }

  if (phase.stage === "verified") {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-6 rounded border border-[#2E302C] bg-[#1E201D] p-7 sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E302C] pb-5">
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded border ${
                  phase.flagged
                    ? "border-[#FF3B30]/50 bg-[#FF3B30]/10"
                    : "border-[#2EE59D]/50 bg-[#2EE59D]/10"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className={`h-5 w-5 ${
                    phase.flagged ? "text-[#FF3B30]" : "text-[#2EE59D]"
                  }`}
                >
                  <path
                    d="M5 13l4 4L19 7"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="animate-check-draw"
                  />
                </svg>
              </div>
              <div>
                <div
                  className={`font-mono text-[11px] font-semibold tracking-[0.12em] uppercase ${
                    phase.flagged ? "text-[#FF3B30]" : "text-[#2EE59D]"
                  }`}
                >
                  {phase.flagged ? "SAVED · FLAGGED FOR REVIEW" : "RUN VERIFIED"}
                </div>
                <h2 className="mt-0.5 font-headline text-2xl tracking-wide text-[#F2F1ED]">
                  ATTEMPT COMPLETE
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {phase.attemptsRemaining > 0 && (
                <a
                  href={`/c/${token}`}
                  className="rounded bg-[#FF5500] px-4 py-2 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#E9E6DF]"
                >
                  RETRY ({phase.attemptsRemaining} LEFT)
                </a>
              )}
              <Link
                href={`/c/${token}/results?attemptId=${encodeURIComponent(attemptId)}`}
                className="rounded border border-[#2E302C] bg-[#222420] px-4 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500]"
              >
                FULL HISTORY
              </Link>
              <Link
                href={`/c/${token}/leaderboard`}
                className="rounded border border-[#2E302C] bg-[#222420] px-4 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-[#91918E] uppercase transition-colors duration-80 hover:text-[#F2F1ED]"
              >
                LEADERBOARD
              </Link>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-4">
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                WPM
              </div>
              <div className="mt-1.5 font-display text-5xl font-bold text-[#FF5500] tabular-nums">
                {phase.wpm}
              </div>
            </div>

            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                ACCURACY
              </div>
              <div className="mt-1.5 font-display text-5xl font-bold text-[#2EE59D] tabular-nums">
                {phase.accuracy}%
              </div>
            </div>

            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                RAW WPM
              </div>
              <div className="mt-1.5 font-display text-4xl font-semibold text-[#F2F1ED] tabular-nums">
                {phase.rawWpm}
              </div>
            </div>

            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                ATTEMPTS LEFT
              </div>
              <div className="mt-1.5 font-display text-4xl font-semibold text-[#F2F1ED] tabular-nums">
                {phase.attemptsRemaining}
                <span className="text-lg text-[#91918E]">/{phase.maxAttempts}</span>
              </div>
              {phase.flagged && phase.flagReasons.length > 0 && (
                <div className="mt-2 font-mono text-[11px] text-[#FF3B30]">
                  {phase.flagReasons.join(", ")}
                </div>
              )}
            </div>
          </div>
        </div>

        <ErrorTelemetryPanel
          samples={phase.telemetry.samples}
          mistakes={phase.telemetry.mistakes}
          keyErrorCounts={phase.telemetry.keyErrorCounts}
          elapsedSec={phase.telemetry.elapsedSec}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div className="rounded border border-[#FF3B30]/50 bg-[#FF3B30]/10 px-4 py-3 font-mono text-xs text-[#FF3B30]">
          {error}
        </div>
      )}

      <TypingTest
        seed={seed}
        mode={mode}
        amount={amount}
        attemptNumber={attemptNumber}
        maxAttempts={maxAttempts}
        allowRestart={false}
        hideResultSummary
        onComplete={handleComplete}
      />
    </div>
  );
}
