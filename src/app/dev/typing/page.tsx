"use client";

import Link from "next/link";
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
    <div className="flex flex-1 flex-col bg-[#191A18] text-[#F2F1ED]">
      <header className="border-b border-[#2E302C] bg-[#1E201D]">
        <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#464744] bg-[#222420] font-mono text-sm font-bold text-[#FF5500]">
              K
            </span>
            <span className="font-display text-xl tracking-wider text-[#F2F1ED]">
              KEYCLASH
            </span>
          </Link>

          <nav className="flex items-center gap-3 font-mono text-xs font-semibold tracking-[0.08em] uppercase">
            <Link
              href="/"
              className="rounded px-3 py-1.5 text-[#91918E] transition-colors duration-80 hover:text-[#F2F1ED]"
            >
              HOME
            </Link>
            <Link
              href="/admin"
              className="rounded border border-[#2E302C] bg-[#222420] px-3.5 py-1.5 text-[#F2F1ED] transition-colors duration-80 hover:border-[#FF5500]"
            >
              ADMIN
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col justify-center gap-6 px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E302C] pb-4">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              PRACTICE SANDBOX · SEED{" "}
              <code className="text-[#FF5500]">{seed}</code>
            </div>
            <h1 className="mt-1 font-display text-2xl tracking-wide text-[#F2F1ED]">
              CALIBRATION ARENA
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { label: "15S", mode: "time", amount: 15 },
                { label: "30S", mode: "time", amount: 30 },
                { label: "60S", mode: "time", amount: 60 },
                { label: "10 WORDS", mode: "words", amount: 10 },
                { label: "25 WORDS", mode: "words", amount: 25 },
              ] as const
            ).map((preset) => {
              const active = mode === preset.mode && amount === preset.amount;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleSelectPreset(preset.mode, preset.amount)}
                  className={`rounded border px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors duration-80 ${
                    active
                      ? "border-[#FF5500] bg-[#FF5500] text-[#191A18]"
                      : "border-[#2E302C] bg-[#222420] text-[#91918E] hover:text-[#F2F1ED]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <TypingTest
          key={`${seed}-${mode}-${amount}`}
          seed={seed}
          mode={mode}
          amount={amount}
          allowRestart
          onRestart={refreshSeed}
          onComplete={() => {}}
        />
      </main>
    </div>
  );
}
