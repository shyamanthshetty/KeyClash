"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { TypingTest } from "@/components/typing/TypingTest";
import { KeyClashLogoMark } from "@/components/ui/KeyClashLogoMark";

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
      <header className="border-b border-[#2E302C] bg-[#191A18]">
        <div className="mx-auto flex min-h-16 w-full max-w-[1400px] items-center justify-between px-6 sm:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <KeyClashLogoMark />
            <span className="font-headline text-[22px] tracking-wide text-[#F2F1ED] uppercase">
              KEYCLASH
            </span>
          </Link>

          <nav className="flex items-center gap-4 font-mono text-[11px] font-semibold tracking-[0.1em] uppercase">
            <Link
              href="/"
              className="text-[#91918E] transition-colors duration-80 hover:text-[#F2F1ED]"
            >
              HOME
            </Link>
            <Link
              href="/admin"
              prefetch={false}
              className="rounded border border-[#2E302C] bg-[#222420] px-3.5 py-1.5 text-[#F2F1ED] transition-colors duration-80 hover:border-[#464744] hover:bg-[#2A2C27]"
            >
              ADMIN
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col justify-start gap-10 px-6 pt-8 pb-10 sm:px-10 sm:pt-14 lg:pt-24 xl:pt-32">
        {/* Centered Monkeytype-style Mode Pill Bar */}
        <div className="flex justify-center">
          <div className="inline-flex flex-wrap items-center gap-1 rounded border border-[#2E302C] bg-[#1E201D] p-1">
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
                  className={`rounded-xs px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors duration-80 ${
                    active
                      ? "bg-[#222420] text-[#FF5500]"
                      : "text-[#91918E] hover:text-[#F2F1ED]"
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
