"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import gsap from "gsap";
import type { KeystrokeEvent } from "@/lib/db/schema";
import { score, type ScoreResult } from "@/lib/scoring";
import { generateChallengeWords } from "@/lib/words";
import {
  ErrorTelemetryPanel,
  type MistakeMarker,
  type TelemetrySample,
} from "@/components/typing/ErrorTelemetryPanel";

export interface TypingTelemetrySummary {
  samples: TelemetrySample[];
  mistakes: MistakeMarker[];
  keyErrorCounts: Record<string, number>;
  elapsedSec: number;
}

export interface TypingTestProps {
  seed: string;
  mode: "time" | "words";
  amount: number;
  allowRestart?: boolean;
  disabled?: boolean;
  hideResultSummary?: boolean;
  attemptNumber?: number;
  maxAttempts?: number;
  onRestart?: () => void;
  onComplete: (
    keystrokes: KeystrokeEvent[],
    previewScore: ScoreResult,
    telemetry: TypingTelemetrySummary
  ) => void | Promise<void>;
}

const MAX_EXTRA_CHARS_PER_WORD = 12;

interface WordItemProps {
  word: string;
  typed: string;
  isCurrent: boolean;
  isPast: boolean;
  activeRef?: React.Ref<HTMLSpanElement>;
}

const WordItem = memo(function WordItem({
  word,
  typed,
  isCurrent,
  isPast,
  activeRef,
}: WordItemProps) {
  const hasWordError = isPast && typed !== word;
  const extraChars = typed.length > word.length ? typed.slice(word.length) : "";
  const isAtEnd = isCurrent && typed.length >= word.length;

  return (
    <span
      ref={activeRef}
      className={`inline-flex ${
        hasWordError
          ? "underline decoration-[#FF3B30]/80 decoration-2 underline-offset-4"
          : ""
      }`}
    >
      {word.split("").map((char, cIdx) => {
        const typedChar = typed[cIdx];
        const isCaretHere = isCurrent && cIdx === typed.length;

        let colorClass = "text-[#91918E]";
        if (typedChar !== undefined) {
          colorClass = typedChar === char ? "text-[#2EE59D]" : "text-[#FF3B30]";
        }

        return (
          <span
            key={cIdx}
            data-caret={isCaretHere ? "true" : undefined}
            className={colorClass}
          >
            {char}
          </span>
        );
      })}

      {extraChars.split("").map((extra, eIdx) => (
        <span key={`extra-${eIdx}`} className="text-[#FF3B30]/75">
          {extra}
        </span>
      ))}

      {isAtEnd && (
        <span data-caret="true" className="inline">
          {"\u200b"}
        </span>
      )}
    </span>
  );
});

export function TypingTest({
  seed,
  mode,
  amount,
  allowRestart = false,
  disabled = false,
  hideResultSummary = false,
  attemptNumber,
  maxAttempts,
  onRestart,
  onComplete,
}: TypingTestProps) {
  const words = useMemo(
    () => generateChallengeWords(seed, mode, amount),
    [seed, mode, amount]
  );

  const [typedWords, setTypedWords] = useState<string[]>(() => words.map(() => ""));
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [finalResult, setFinalResult] = useState<ScoreResult | null>(null);
  const [focused, setFocused] = useState(true);
  const [tabArmed, setTabArmed] = useState(false);
  const [timeLeftMs, setTimeLeftMs] = useState<number>(
    mode === "time" ? amount * 1000 : 0
  );
  const [elapsedSec, setElapsedSec] = useState(0);
  const [telemetrySamples, setTelemetrySamples] = useState<TelemetrySample[]>([]);
  const [mistakeMarkers, setMistakeMarkers] = useState<MistakeMarker[]>([]);
  const [keyErrorCounts, setKeyErrorCounts] = useState<Record<string, number>>({});

  const startPerfRef = useRef<number | null>(null);
  const keystrokesRef = useRef<KeystrokeEvent[]>([]);
  const typedWordsRef = useRef<string[]>(words.map(() => ""));
  const currentWordIndexRef = useRef(0);
  const completedRef = useRef(false);
  const totalPressesRef = useRef(0);
  const correctPressesRef = useRef(0);
  const mistakesRef = useRef<MistakeMarker[]>([]);
  const keyErrorCountsRef = useRef<Record<string, number>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const wordsWrapperRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLSpanElement>(null);
  const caretElRef = useRef<HTMLSpanElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotionRef = useRef(false);
  const caretMotionRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    targetX: 0,
    targetY: 0,
    initialized: false,
  });
  const tabTimerRef = useRef<number | null>(null);
  const blurTimerRef = useRef<number | null>(null);

  const finishTest = useCallback(
    (finalKeystrokes: KeystrokeEvent[]) => {
      if (completedRef.current) return;
      completedRef.current = true;
      const preview = score(words, finalKeystrokes, { mode, amount });
      const finalSec =
        startPerfRef.current !== null
          ? (performance.now() - startPerfRef.current) / 1000
          : preview.elapsedMs / 1000;
      const finalAcc =
        totalPressesRef.current > 0
          ? Number(
              ((correctPressesRef.current / totalPressesRef.current) * 100).toFixed(1)
            )
          : 100;
      const finalSamples = [
        ...telemetrySamples,
        { tSec: finalSec, accuracy: finalAcc },
      ];
      const finalMistakes = mistakesRef.current;
      const finalErrors = { ...keyErrorCountsRef.current };

      setElapsedSec(finalSec);
      setTelemetrySamples(finalSamples);
      setMistakeMarkers(finalMistakes);
      setKeyErrorCounts(finalErrors);
      setFinalResult(preview);
      setFinished(true);
      void onComplete(finalKeystrokes, preview, {
        samples: finalSamples,
        mistakes: finalMistakes,
        keyErrorCounts: finalErrors,
        elapsedSec: finalSec,
      });
    },
    [words, mode, amount, onComplete, telemetrySamples]
  );

  const resetTest = useCallback(() => {
    if (!allowRestart) return;
    if (onRestart) {
      onRestart();
      return;
    }
    if (tabTimerRef.current) {
      window.clearTimeout(tabTimerRef.current);
      tabTimerRef.current = null;
    }
    const empty = words.map(() => "");
    startPerfRef.current = null;
    keystrokesRef.current = [];
    typedWordsRef.current = empty;
    currentWordIndexRef.current = 0;
    caretMotionRef.current.initialized = false;
    caretMotionRef.current.vx = 0;
    caretMotionRef.current.vy = 0;
    completedRef.current = false;
    totalPressesRef.current = 0;
    correctPressesRef.current = 0;
    mistakesRef.current = [];
    keyErrorCountsRef.current = {};
    setTypedWords(empty);
    setCurrentWordIndex(0);
    setStarted(false);
    setFinished(false);
    setFinalResult(null);
    setTabArmed(false);
    setTimeLeftMs(mode === "time" ? amount * 1000 : 0);
    setElapsedSec(0);
    setTelemetrySamples([]);
    setMistakeMarkers([]);
    setKeyErrorCounts({});
    window.requestAnimationFrame(() => {
      containerRef.current?.focus();
    });
  }, [allowRestart, onRestart, words, mode, amount]);

  // Global Tab + Enter quick-restart shortcut when allowRestart is enabled
  useEffect(() => {
    if (!allowRestart) return;

    function handleGlobalKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key === "Tab") {
        e.preventDefault();
        setTabArmed(true);
        if (tabTimerRef.current) window.clearTimeout(tabTimerRef.current);
        tabTimerRef.current = window.setTimeout(() => {
          setTabArmed(false);
        }, 2500);
        return;
      }

      if (e.key === "Enter" && tabTimerRef.current !== null) {
        e.preventDefault();
        resetTest();
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
      if (tabTimerRef.current) {
        window.clearTimeout(tabTimerRef.current);
      }
    };
  }, [allowRestart, resetTest]);

  // Focus typing area on mount and clean up blur timer
  useEffect(() => {
    containerRef.current?.focus();
    return () => {
      if (blurTimerRef.current) {
        window.clearTimeout(blurTimerRef.current);
      }
    };
  }, []);

  // Track OS reduced-motion preference
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    prefersReducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      prefersReducedMotionRef.current = e.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Continuous critically-damped spring via GSAP ticker so fast typing glides without stopping at each letter
  useLayoutEffect(() => {
    const caret = caretElRef.current;
    const wrapper = wordsWrapperRef.current;
    const motion = caretMotionRef.current;
    if (!caret || finished) {
      motion.initialized = false;
      motion.vx = 0;
      motion.vy = 0;
      return;
    }

    const setX = gsap.quickSetter(caret, "x", "px");
    const setY = gsap.quickSetter(caret, "y", "px");
    const omega = 26;

    const stepAxis = (pos: number, vel: number, target: number, dt: number) => {
      const diff = pos - target;
      const decay = Math.exp(-omega * dt);
      const term = vel + omega * diff;
      const nextPos = target + (diff + term * dt) * decay;
      const nextVel = (vel - omega * term * dt) * decay;
      return [nextPos, nextVel] as const;
    };

    const tick = (_time: number, deltaMs: number) => {
      if (!motion.initialized) return;
      if (prefersReducedMotionRef.current) {
        if (motion.x !== motion.targetX || motion.y !== motion.targetY) {
          motion.x = motion.targetX;
          motion.y = motion.targetY;
          motion.vx = 0;
          motion.vy = 0;
          setX(motion.x);
          setY(motion.y);
        }
        return;
      }

      const dt = Math.min(deltaMs / 1000, 0.05);
      if (dt <= 0) return;

      const settledX =
        Math.abs(motion.x - motion.targetX) < 0.05 && Math.abs(motion.vx) < 0.5;
      const settledY =
        Math.abs(motion.y - motion.targetY) < 0.05 && Math.abs(motion.vy) < 0.5;

      if (settledX && settledY) {
        if (motion.x !== motion.targetX || motion.y !== motion.targetY) {
          motion.x = motion.targetX;
          motion.y = motion.targetY;
          motion.vx = 0;
          motion.vy = 0;
          setX(motion.x);
          setY(motion.y);
        }
        return;
      }

      const [nx, nvx] = stepAxis(motion.x, motion.vx, motion.targetX, dt);
      const [ny, nvy] = stepAxis(motion.y, motion.vy, motion.targetY, dt);
      motion.x = nx;
      motion.vx = nvx;
      motion.y = ny;
      motion.vy = nvy;
      setX(nx);
      setY(ny);
    };

    const snapToCurrentTarget = () => {
      if (!wrapper) return;
      const target = wrapper.querySelector<HTMLElement>('[data-caret="true"]');
      if (!target) return;
      const wrapperRect = wrapper.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const x = targetRect.left - wrapperRect.left;
      const y = targetRect.top - wrapperRect.top + 8;
      const height = Math.max(26, targetRect.height - 16);
      motion.x = x;
      motion.y = y;
      motion.targetX = x;
      motion.targetY = y;
      motion.vx = 0;
      motion.vy = 0;
      motion.initialized = true;
      gsap.set(caret, { x, y, height });
    };

    let resizeObserver: ResizeObserver | null = null;
    if (wrapper && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        snapToCurrentTarget();
      });
      resizeObserver.observe(wrapper);
    }

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      resizeObserver?.disconnect();
      gsap.killTweensOf(caret);
      motion.initialized = false;
      motion.vx = 0;
      motion.vy = 0;
    };
  }, [finished]);

  // Idle caret blink before typing begins
  useEffect(() => {
    const caret = caretElRef.current;
    if (!caret || finished) return;

    if (!started && focused && !prefersReducedMotionRef.current) {
      const tween = gsap.to(caret, {
        opacity: 0.25,
        duration: 0.55,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      return () => {
        tween.kill();
        gsap.set(caret, { opacity: 1 });
      };
    }

    gsap.set(caret, { opacity: 1 });
  }, [started, finished, focused]);

  // Animate results card entrance on completion
  useLayoutEffect(() => {
    if (!finished || hideResultSummary || !resultsRef.current) return;
    if (prefersReducedMotionRef.current) return;

    const tween = gsap.fromTo(
      resultsRef.current,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }
    );
    return () => {
      tween.kill();
    };
  }, [finished, hideResultSummary]);

  // Scroll active word and animate caret to [data-caret="true"] via GSAP
  const currentTypedWord = typedWords[currentWordIndex] ?? "";
  useLayoutEffect(() => {
    if (finished) return;

    activeWordRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "auto",
    });

    const wrapper = wordsWrapperRef.current;
    const caret = caretElRef.current;
    if (!wrapper || !caret) return;

    const target = wrapper.querySelector<HTMLElement>('[data-caret="true"]');
    if (!target) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const x = targetRect.left - wrapperRect.left;
    const y = targetRect.top - wrapperRect.top + 8;
    const height = Math.max(26, targetRect.height - 16);

    const motion = caretMotionRef.current;
    motion.targetX = x;
    motion.targetY = y;

    if (!motion.initialized || prefersReducedMotionRef.current) {
      motion.x = x;
      motion.y = y;
      motion.vx = 0;
      motion.vy = 0;
      motion.initialized = true;
      gsap.set(caret, { x, y, height });
    } else {
      // On line wrap, snap X to the new line start so the caret drops down cleanly instead of sweeping diagonally
      if (Math.abs(y - motion.y) > 20) {
        motion.x = x;
        motion.vx = 0;
        gsap.set(caret, { x, height });
      } else {
        gsap.set(caret, { height });
      }
    }
  }, [currentWordIndex, currentTypedWord, finished]);

  // Timer + background telemetry sampling (no live WPM distraction)
  useEffect(() => {
    if (!started || finished) return;

    let tick = 0;
    const interval = window.setInterval(() => {
      if (startPerfRef.current === null) return;
      const elapsed = performance.now() - startPerfRef.current;
      const sec = elapsed / 1000;
      setElapsedSec(sec);

      if (mode === "time") {
        const remaining = Math.max(0, amount * 1000 - elapsed);
        setTimeLeftMs(remaining);
        if (remaining <= 0) {
          window.clearInterval(interval);
          finishTest(keystrokesRef.current);
          return;
        }
      }

      tick++;
      if (tick % 5 === 0) {
        const acc =
          totalPressesRef.current > 0
            ? Number(
                ((correctPressesRef.current / totalPressesRef.current) * 100).toFixed(1)
              )
            : 100;
        setTelemetrySamples((prev) => [...prev, { tSec: sec, accuracy: acc }]);
        setMistakeMarkers(mistakesRef.current);
        setKeyErrorCounts({ ...keyErrorCountsRef.current });
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [started, finished, mode, amount, finishTest]);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (disabled || finished || completedRef.current) return;

    // Handle Ctrl+Backspace / Alt+Backspace (Option+Backspace on macOS) to clear whole word
    if ((e.ctrlKey || e.altKey) && e.key === "Backspace") {
      e.preventDefault();
      if (startPerfRef.current === null) return;

      const t = Math.max(0, Math.round(performance.now() - startPerfRef.current));
      keystrokesRef.current.push({ k: "CtrlBackspace", t });

      const idx = currentWordIndexRef.current;
      const currentTyped = typedWordsRef.current[idx];
      if (currentTyped.length > 0) {
        typedWordsRef.current[idx] = "";
        setTypedWords((prev) => {
          const copy = prev.slice();
          copy[idx] = "";
          return copy;
        });
      } else if (idx > 0) {
        const prevIdx = idx - 1;
        if (typedWordsRef.current[prevIdx] !== words[prevIdx]) {
          currentWordIndexRef.current = prevIdx;
          typedWordsRef.current[prevIdx] = "";
          setCurrentWordIndex(prevIdx);
          setTypedWords((prev) => {
            const copy = prev.slice();
            copy[prevIdx] = "";
            return copy;
          });
        }
      }
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) {
      const lower = e.key.toLowerCase();
      if (lower === "v" || lower === "c" || lower === "x" || lower === "a") {
        e.preventDefault();
      }
      return;
    }

    if (e.key === "Tab" || e.key === "Enter") {
      return;
    }

    const key = e.key;
    const isAllowedKey = key === "Backspace" || key === " " || key.length === 1;
    if (!isAllowedKey) return;

    e.preventDefault();

    const now = performance.now();
    if (startPerfRef.current === null) {
      if (key === "Backspace" || key === " ") return;
      startPerfRef.current = now;
      setStarted(true);
    }

    const t = Math.max(0, Math.round(now - startPerfRef.current));
    keystrokesRef.current.push({ k: key, t });

    const idx = currentWordIndexRef.current;
    if (idx >= words.length) return;

    const expectedWord = words[idx];
    const currentTyped = typedWordsRef.current[idx];

    if (key === "Backspace") {
      if (currentTyped.length > 0) {
        const nextTyped = currentTyped.slice(0, -1);
        typedWordsRef.current[idx] = nextTyped;
        setTypedWords((prev) => {
          const copy = prev.slice();
          copy[idx] = nextTyped;
          return copy;
        });
      } else if (idx > 0) {
        const prevIdx = idx - 1;
        if (typedWordsRef.current[prevIdx] !== words[prevIdx]) {
          currentWordIndexRef.current = prevIdx;
          setCurrentWordIndex(prevIdx);
        }
      }
      return;
    }

    if (key === " ") {
      if (currentTyped.length === 0) {
        return;
      }

      totalPressesRef.current++;
      if (currentTyped === expectedWord) {
        correctPressesRef.current++;
      } else {
        mistakesRef.current = [
          ...mistakesRef.current,
          { tSec: t / 1000, expectedChar: " " },
        ];
        keyErrorCountsRef.current[" "] =
          (keyErrorCountsRef.current[" "] ?? 0) + 1;
      }

      if (idx === words.length - 1) {
        finishTest(keystrokesRef.current);
      } else {
        const nextIdx = idx + 1;
        currentWordIndexRef.current = nextIdx;
        setCurrentWordIndex(nextIdx);
      }
      return;
    }

    if (currentTyped.length >= expectedWord.length + MAX_EXTRA_CHARS_PER_WORD) {
      return;
    }

    const expectedChar = expectedWord[currentTyped.length];
    const isCorrectChar =
      currentTyped.length < expectedWord.length && key === expectedChar;
    totalPressesRef.current++;
    if (isCorrectChar) {
      correctPressesRef.current++;
    } else {
      const errKey = expectedChar ?? key;
      mistakesRef.current = [
        ...mistakesRef.current,
        { tSec: t / 1000, expectedChar: errKey },
      ];
      keyErrorCountsRef.current[errKey] =
        (keyErrorCountsRef.current[errKey] ?? 0) + 1;

      if (caretElRef.current && !prefersReducedMotionRef.current) {
        gsap.fromTo(
          caretElRef.current,
          { backgroundColor: "#FF3B30" },
          {
            backgroundColor: "#FF5500",
            duration: 0.25,
            ease: "power2.out",
            overwrite: "auto",
          }
        );
      }
    }

    const nextTyped = currentTyped + key;
    typedWordsRef.current[idx] = nextTyped;
    setTypedWords((prev) => {
      const copy = prev.slice();
      copy[idx] = nextTyped;
      return copy;
    });

    if (mode === "words" && idx === words.length - 1 && nextTyped === expectedWord) {
      finishTest(keystrokesRef.current);
    }
  }

  function preventClipboardOrDrop(
    e: ClipboardEvent<HTMLDivElement> | DragEvent<HTMLDivElement> | MouseEvent<HTMLDivElement>
  ) {
    e.preventDefault();
  }

  const timeSecondsDisplay = Math.ceil(timeLeftMs / 1000);

  if (finished && finalResult) {
    if (hideResultSummary) {
      return null;
    }
    return (
      <div ref={resultsRef} className="flex flex-col gap-6">
        <div className="flex flex-col justify-between gap-6 rounded border border-[#2E302C] bg-[#1E201D] p-7 sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E302C] pb-5">
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                {mode === "time" ? `${amount}S TIME` : `${amount} WORDS`}
              </div>
              <h2 className="mt-1 font-headline text-2xl tracking-wide text-[#F2F1ED]">
                RUN COMPLETE
              </h2>
            </div>

            {allowRestart && (
              <button
                type="button"
                onClick={resetTest}
                className="rounded bg-[#FF5500] px-5 py-2.5 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#E9E6DF]"
              >
                TRY AGAIN
              </button>
            )}
          </div>

          <div className="grid gap-8 sm:grid-cols-4">
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                WPM
              </div>
              <div className="mt-2 font-display text-5xl font-bold text-[#FF5500] tabular-nums sm:text-6xl">
                {finalResult.wpm}
              </div>
            </div>

            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                ACCURACY
              </div>
              <div className="mt-2 font-display text-5xl font-bold text-[#2EE59D] tabular-nums sm:text-6xl">
                {finalResult.accuracy}%
              </div>
            </div>

            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                RAW WPM
              </div>
              <div className="mt-2 font-display text-4xl font-semibold text-[#F2F1ED] tabular-nums">
                {finalResult.rawWpm}
              </div>
            </div>

            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
                STATUS
              </div>
              <div className="mt-3 font-mono text-xs uppercase">
                {finalResult.flagged ? (
                  <span className="rounded border border-[#FF3B30]/40 bg-[#FF3B30]/15 px-3 py-1.5 text-[#FF3B30]">
                    FLAGGED ({finalResult.flagReasons.join(", ")})
                  </span>
                ) : (
                  <span className="rounded border border-[#2EE59D]/40 bg-[#2EE59D]/10 px-3 py-1.5 text-[#2EE59D]">
                    VERIFIED
                  </span>
                )}
              </div>
              <div className="mt-3 font-mono text-xs text-[#91918E] tabular-nums">
                {finalResult.correctChars} correct chars ·{" "}
                {(finalResult.elapsedMs / 1000).toFixed(1)}s
              </div>
            </div>
          </div>
        </div>

        <ErrorTelemetryPanel
          samples={telemetrySamples}
          mistakes={mistakeMarkers}
          keyErrorCounts={keyErrorCounts}
          elapsedSec={elapsedSec}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Subtle Top Bar aligned with word edges */}
      <div className="flex items-center justify-between px-1 sm:px-3">
        <div className="flex items-baseline gap-3">
          {mode === "time" ? (
            <span className="font-display text-2xl font-bold text-[#FF5500] tabular-nums">
              {timeSecondsDisplay}
            </span>
          ) : (
            <span className="font-display text-2xl font-bold text-[#FF5500] tabular-nums">
              {Math.min(currentWordIndex + (finished ? 1 : 0), words.length)}
              <span className="text-base text-[#91918E]">/{words.length}</span>
            </span>
          )}
        </div>

        {attemptNumber && maxAttempts && (
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase tabular-nums">
              ATTEMPT {attemptNumber} OF {maxAttempts}
            </span>
            <div className="flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: maxAttempts }).map((_, i) => {
                const idx = i + 1;
                const barClass =
                  idx < attemptNumber
                    ? "bg-[#91918E]"
                    : idx === attemptNumber
                      ? "bg-[#FF5500]"
                      : "border border-[#464744] bg-[#191A18]";
                return (
                  <span key={idx} className={`h-2 w-3.5 rounded-xs ${barClass}`} />
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Monkeytype-proportioned 3-Line Typing Canvas */}
      <div
        ref={containerRef}
        tabIndex={0}
        role="textbox"
        aria-label="Typing test area"
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (blurTimerRef.current) {
            window.clearTimeout(blurTimerRef.current);
            blurTimerRef.current = null;
          }
          setFocused(true);
        }}
        onBlur={() => {
          if (blurTimerRef.current) {
            window.clearTimeout(blurTimerRef.current);
          }
          blurTimerRef.current = window.setTimeout(() => {
            setFocused(false);
          }, 150);
        }}
        onPaste={preventClipboardOrDrop}
        onCopy={preventClipboardOrDrop}
        onCut={preventClipboardOrDrop}
        onDrop={preventClipboardOrDrop}
        onContextMenu={preventClipboardOrDrop}
        onClick={() => containerRef.current?.focus()}
        className="relative h-[174px] overflow-hidden bg-transparent px-1 py-1.5 font-mono text-[24px] leading-[54px] tracking-[0.03em] outline-none select-none sm:px-3 sm:text-[28px]"
      >
        {!focused && !finished && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#191A18]/90">
            <span className="rounded border border-[#464744] bg-[#222420] px-4 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase">
              CLICK TO FOCUS AND CONTINUE TYPING
            </span>
          </div>
        )}

        <div ref={wordsWrapperRef} className="relative flex flex-wrap gap-x-3.5 gap-y-0">
          {/* Smooth GSAP-animated caret */}
          {!finished && (
            <span
              ref={caretElRef}
              aria-hidden="true"
              style={{ height: "36px" }}
              className="pointer-events-none absolute top-0 left-0 w-[2.5px] rounded-xs bg-[#FF5500] will-change-transform"
            />
          )}

          {words.map((word, wIdx) => {
            const isCurrent = wIdx === currentWordIndex && !finished;
            return (
              <WordItem
                key={wIdx}
                word={word}
                typed={typedWords[wIdx] ?? ""}
                isCurrent={isCurrent}
                isPast={wIdx < currentWordIndex}
                activeRef={isCurrent ? activeWordRef : undefined}
              />
            );
          })}
        </div>
      </div>

      {allowRestart && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={resetTest}
            aria-label="Restart test"
            title="Restart test (Tab + Enter)"
            className="rounded p-2 font-mono text-sm text-[#91918E] transition-colors duration-80 hover:text-[#F2F1ED]"
          >
            ↻
          </button>
        </div>
      )}

      <p className="pt-2 text-center font-mono text-[11px] tracking-[0.08em] text-[#91918E] uppercase">
        {tabArmed && allowRestart ? (
          <span className="text-[#FF5500]">PRESS ENTER TO RESTART</span>
        ) : !started ? (
          "START TYPING TO BEGIN · CTRL+BACKSPACE CLEARS WORD · PASTE DISABLED"
        ) : finished ? (
          "TEST COMPLETE"
        ) : allowRestart ? (
          "CTRL+BACKSPACE TO CLEAR WORD · TAB + ENTER TO RESTART"
        ) : (
          "CTRL+BACKSPACE TO CLEAR WORD · SPACE FOR NEXT WORD"
        )}
      </p>
    </div>
  );
}
