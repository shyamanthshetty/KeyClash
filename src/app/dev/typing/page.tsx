"use client";

import { useCallback, useState } from "react";
import { TypingTest } from "@/components/typing/TypingTest";

const INITIAL_DEMO_SEED = "keyclash-demo-seed-2026";

export default function DevTypingPage() {
  const [mode, setMode] = useState<"time" | "words">("time");
  const [amount, setAmount] = useState<number>(30);
  const [seed, setSeed] = useState<string>(INITIAL_DEMO_SEED);

  const refreshSeed = useCallback(() => {
    setSeed(`demo-${Math.random().toString(36).slice(2, 10)}`);
  }, []);

  function handleSelectPreset(nextMode: "time" | "words", nextAmount: number) {
    setMode(nextMode);
    setAmount(nextAmount);
    refreshSeed();
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950 px-6 py-10 text-zinc-100 sm:px-12">
      <div className="flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">KeyClash Engine Playground</h1>
            <p className="text-xs text-zinc-400">
              Deterministic seed: <code className="text-amber-300">{seed}</code>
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
          key={`${seed}-${mode}-${amount}`}
          seed={seed}
          mode={mode}
          amount={amount}
          allowRestart
          onRestart={refreshSeed}
          onComplete={() => {}}
        />
      </div>
    </div>
  );
}
