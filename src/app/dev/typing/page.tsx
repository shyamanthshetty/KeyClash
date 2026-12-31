"use client";

import gsap from "gsap";
import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { TypingTest } from "@/components/typing/TypingTest";
import { KeyClashLogoMark } from "@/components/ui/KeyClashLogoMark";

const INITIAL_DEMO_SEED = "keyclash-demo-seed-2026";

const PRESETS = [
  { label: "15S", mode: "time", amount: 15 },
  { label: "30S", mode: "time", amount: 30 },
  { label: "60S", mode: "time", amount: 60 },
  { label: "10 WORDS", mode: "words", amount: 10 },
  { label: "25 WORDS", mode: "words", amount: 25 },
] as const;

export default function DevTypingPage() {
  const [mode, setMode] = useState<"time" | "words">("time");
  const [amount, setAmount] = useState<number>(30);
  const [seed, setSeed] = useState<string>(INITIAL_DEMO_SEED);

  const pillGroupRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const indicatorInitializedRef = useRef(false);
  const testStageRef = useRef<HTMLDivElement>(null);
  const isFirstRenderRef = useRef(true);

  const refreshSeed = useCallback(() => {
    setSeed(`demo-${Math.random().toString(36).slice(2, 10)}`);
  }, []);

  function handleSelectPreset(nextMode: "time" | "words", nextAmount: number) {
    setMode(nextMode);
    setAmount(nextAmount);
    refreshSeed();
  }

  const syncIndicator = useCallback(
    (animate: boolean) => {
      const indicator = indicatorRef.current;
      const activePreset = PRESETS.find((p) => p.mode === mode && p.amount === amount);
      const activeBtn = activePreset ? buttonRefs.current[activePreset.label] : null;
      if (!indicator || !activeBtn) return;

      const x = activeBtn.offsetLeft;
      const y = activeBtn.offsetTop;
      const width = activeBtn.offsetWidth;
      const height = activeBtn.offsetHeight;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!animate || reducedMotion) {
        gsap.set(indicator, { x, y, width, height, opacity: 1 });
      } else {
        gsap.to(indicator, {
          x,
          y,
          width,
          height,
          opacity: 1,
          duration: 0.22,
          ease: "power3.out",
          overwrite: "auto",
        });
      }
    },
    [mode, amount]
  );

  // Slide active pill indicator between time/word tabs
  useLayoutEffect(() => {
    syncIndicator(indicatorInitializedRef.current);
    indicatorInitializedRef.current = true;
  }, [syncIndicator]);

  // Re-align indicator only when the pill group itself resizes
  useLayoutEffect(() => {
    const group = pillGroupRef.current;
    if (!group || typeof ResizeObserver === "undefined") return;

    let lastWidth = group.clientWidth;
    let lastHeight = group.clientHeight;
    const resizeObserver = new ResizeObserver(() => {
      if (group.clientWidth === lastWidth && group.clientHeight === lastHeight) {
        return;
      }
      lastWidth = group.clientWidth;
      lastHeight = group.clientHeight;
      syncIndicator(false);
    });
    resizeObserver.observe(group);

    return () => {
      resizeObserver.disconnect();
    };
  }, [syncIndicator]);

  // Subtle fade/slide on the typing stage when switching presets or restarting
  useLayoutEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    const stage = testStageRef.current;
    if (!stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tween = gsap.fromTo(
      stage,
      { opacity: 0, y: 4 },
      { opacity: 1, y: 0, duration: 0.12, ease: "power2.out", overwrite: "auto" }
    );
    return () => {
      tween.kill();
    };
  }, [seed, mode, amount]);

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

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col justify-start gap-8 px-6 pt-[clamp(1rem,8vh,7rem)] pb-6 sm:px-10">
        {/* Centered Monkeytype-style Mode Pill Bar */}
        <div className="flex justify-center">
          <div
            ref={pillGroupRef}
            className="relative inline-flex flex-wrap items-center gap-1 rounded border border-[#2E302C] bg-[#1E201D] p-1"
          >
            <span
              ref={indicatorRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 rounded-xs bg-[#222420] opacity-0"
            />
            {PRESETS.map((preset) => {
              const active = mode === preset.mode && amount === preset.amount;
              return (
                <button
                  key={preset.label}
                  ref={(el) => {
                    buttonRefs.current[preset.label] = el;
                  }}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelectPreset(preset.mode, preset.amount)}
                  className={`relative z-10 cursor-pointer rounded-xs px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors duration-150 ${
                    active ? "text-[#FF5500]" : "text-[#91918E] hover:text-[#F2F1ED]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div ref={testStageRef}>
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
      </main>
    </div>
  );
}
