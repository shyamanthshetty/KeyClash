"use client";

import gsap from "gsap";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { TypingTest } from "@/components/typing/TypingTest";
import type { KeystrokeEvent } from "@/lib/db/schema";

const INITIAL_DEMO_SEED = "keyclash-demo-seed-2026";

const PRESETS = [
  { label: "15S", mode: "time", amount: 15 },
  { label: "30S", mode: "time", amount: 30 },
  { label: "60S", mode: "time", amount: 60 },
  { label: "10 WORDS", mode: "words", amount: 10 },
  { label: "25 WORDS", mode: "words", amount: 25 },
] as const;

export function PracticeClient() {
  const [mode, setMode] = useState<"time" | "words">("time");
  const [amount, setAmount] = useState<number>(30);
  const [seed, setSeed] = useState<string>(INITIAL_DEMO_SEED);
  const [savedStatus, setSavedStatus] = useState<
    "idle" | "saving" | "saved" | "guest"
  >("idle");

  const pillGroupRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const indicatorInitializedRef = useRef(false);
  const testStageRef = useRef<HTMLDivElement>(null);
  const isFirstRenderRef = useRef(true);

  const refreshSeed = useCallback(() => {
    setSeed(`demo-${Math.random().toString(36).slice(2, 10)}`);
    setSavedStatus("idle");
  }, []);

  function handleSelectPreset(nextMode: "time" | "words", nextAmount: number) {
    setMode(nextMode);
    setAmount(nextAmount);
    refreshSeed();
  }

  const syncIndicator = useCallback(
    (animate: boolean) => {
      const indicator = indicatorRef.current;
      const activePreset = PRESETS.find(
        (p) => p.mode === mode && p.amount === amount
      );
      const activeBtn = activePreset
        ? buttonRefs.current[activePreset.label]
        : null;
      if (!indicator || !activeBtn) return;

      const x = activeBtn.offsetLeft;
      const y = activeBtn.offsetTop;
      const width = activeBtn.offsetWidth;
      const height = activeBtn.offsetHeight;
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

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

  useLayoutEffect(() => {
    syncIndicator(indicatorInitializedRef.current);
    indicatorInitializedRef.current = true;
  }, [syncIndicator]);

  useLayoutEffect(() => {
    const group = pillGroupRef.current;
    if (!group || typeof ResizeObserver === "undefined") return;

    let lastWidth = group.clientWidth;
    let lastHeight = group.clientHeight;
    const resizeObserver = new ResizeObserver(() => {
      if (
        group.clientWidth === lastWidth &&
        group.clientHeight === lastHeight
      ) {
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

  async function handleComplete(keystrokes: KeystrokeEvent[]) {
    setSavedStatus("saving");
    try {
      const res = await fetch("/api/practice/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, amount, seed, keystrokes }),
      });
      if (res.status === 401) {
        setSavedStatus("guest");
        return;
      }
      if (res.ok) {
        setSavedStatus("saved");
      } else {
        setSavedStatus("idle");
      }
    } catch {
      setSavedStatus("idle");
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col justify-start gap-8 px-6 pt-[clamp(1rem,8vh,7rem)] pb-6 sm:px-10">
      <div className="flex flex-col items-center gap-3">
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

        {savedStatus === "saving" && (
          <span className="font-mono text-[10px] tracking-[0.1em] text-[#91918E] uppercase">
            SYNCING TELEMETRY...
          </span>
        )}
        {savedStatus === "saved" && (
          <span className="font-mono text-[10px] tracking-[0.1em] text-[#2EE59D] uppercase">
            ✓ RUN SAVED TO DASHBOARD
          </span>
        )}
        {savedStatus === "guest" && (
          <span className="font-mono text-[10px] tracking-[0.1em] text-[#91918E] uppercase">
            SIGN IN TO SAVE RUNS TO YOUR DASHBOARD
          </span>
        )}
      </div>

      <div ref={testStageRef}>
        <TypingTest
          key={`${seed}-${mode}-${amount}`}
          seed={seed}
          mode={mode}
          amount={amount}
          allowRestart
          onRestart={refreshSeed}
          onComplete={(keystrokes) => {
            void handleComplete(keystrokes);
          }}
        />
      </div>
    </main>
  );
}
