"use client";

import { useState } from "react";
import { TypingTest } from "@/components/typing/TypingTest";
import type { KeystrokeEvent } from "@/lib/db/schema";
import type { ScoreResult } from "@/lib/scoring";

const DEMO_SEED = "keyclash-demo-seed-2026";

export default function DevTypingPage() {
  const [mode, setMode] = useState<"time" | "words">("time");
  const [amount, setAmount] = useState<number>(30);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [keystrokeCount, setKeystrokeCount] = useState<number>(0);

  function handleSelectPreset(nextMode: "time" | "words", nextAmount: number) {
    setMode(nextMode);
    setAmount(nextAmount);
    setResult(null);
    setKeystrokeCount(0);
  }

  function handleComplete(keystrokes: KeystrokeEvent[], preview: ScoreResult) {
    setKeystrokeCount(keystrokes.length);
    setResult(preview);
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950 px-6 py-12 text-zinc-100">
      <div className="flex w-full max-w-4xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">KeyClash Engine Playground</h1>
            <p className="text-xs text-zinc-400">
              Deterministic seed: <code className="text-amber-300">{DEMO_SEED}</code>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { label: "15s", mode: "time", amount: 15 },
                { label: "30s", mode: "time", amount: 30 },
                { label: "60s", mode: "time", amount: 60 },
                { label: "10 words", mode: "words", amount: 10 },
                { label: "25 words", mode: "words", amount: 25 },
              ] as const
            ).map((preset) => {
              const active = mode === preset.mode && amount === preset.amount;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleSelectPreset(preset.mode, preset.amount)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-amber-400 bg-amber-400/15 text-amber-300"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </header>

        <TypingTest
          key={`${DEMO_SEED}-${mode}-${amount}`}
          seed={DEMO_SEED}
          mode={mode}
          amount={amount}
          allowRestart
          onComplete={handleComplete}
        />

        {result && (
          <section className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 sm:grid-cols-4">
            <div>
              <div className="text-xs text-zinc-400">WPM</div>
              <div className="mt-1 font-mono text-3xl font-bold text-amber-400">
                {result.wpm}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Raw WPM</div>
              <div className="mt-1 font-mono text-3xl font-bold text-zinc-200">
                {result.rawWpm}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Accuracy</div>
              <div className="mt-1 font-mono text-3xl font-bold text-emerald-400">
                {result.accuracy}%
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Keystrokes / Flagged</div>
              <div className="mt-1 font-mono text-sm text-zinc-300">
                {keystrokeCount} events ·{" "}
                <span className={result.flagged ? "text-red-400" : "text-emerald-400"}>
                  {result.flagged ? result.flagReasons.join(", ") : "Clean"}
                </span>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
