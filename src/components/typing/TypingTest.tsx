"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import type { KeystrokeEvent } from "@/lib/db/schema";
import { replayKeystrokes, score, type ScoreResult } from "@/lib/scoring";
import { generateChallengeWords } from "@/lib/words";

export interface TypingTestProps {
  seed: string;
  mode: "time" | "words";
  amount: number;
  allowRestart?: boolean;
  disabled?: boolean;
  onComplete: (keystrokes: KeystrokeEvent[], previewScore: ScoreResult) => void | Promise<void>;
}

export function TypingTest({
  seed,
  mode,
  amount,
  allowRestart = false,
  disabled = false,
  onComplete,
}: TypingTestProps) {
  const words = useMemo(
    () => generateChallengeWords(seed, mode, amount),
    [seed, mode, amount]
  );

  const [keystrokes, setKeystrokes] = useState<KeystrokeEvent[]>([]);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [focused, setFocused] = useState(true);
  const [timeLeftMs, setTimeLeftMs] = useState<number>(
    mode === "time" ? amount * 1000 : 0
  );
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const startPerfRef = useRef<number | null>(null);
  const keystrokesRef = useRef<KeystrokeEvent[]>([]);
  const completedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLSpanElement>(null);

  const replay = useMemo(
    () => replayKeystrokes(words, keystrokes, mode),
    [words, keystrokes, mode]
  );

  const finishTest = useCallback(
    (finalKeystrokes: KeystrokeEvent[]) => {
      if (completedRef.current) return;
      completedRef.current = true;
      setFinished(true);
      const preview = score(words, finalKeystrokes, { mode, amount });
      void onComplete(finalKeystrokes, preview);
    },
    [words, mode, amount, onComplete]
  );

  const resetTest = useCallback(() => {
    if (!allowRestart) return;
    startPerfRef.current = null;
    keystrokesRef.current = [];
    completedRef.current = false;
    setKeystrokes([]);
    setStarted(false);
    setFinished(false);
    setTimeLeftMs(mode === "time" ? amount * 1000 : 0);
    setElapsedMs(0);
    containerRef.current?.focus();
  }, [allowRestart, mode, amount]);

  // Focus typing area on mount
  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  // Scroll active word into view smoothly
  useEffect(() => {
    activeWordRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [replay.currentWordIndex]);

  // Timer loop while test is running
  useEffect(() => {
    if (!started || finished) return;

    const interval = window.setInterval(() => {
      if (startPerfRef.current === null) return;
      const elapsed = performance.now() - startPerfRef.current;
      setElapsedMs(elapsed);

      if (mode === "time") {
        const remaining = Math.max(0, amount * 1000 - elapsed);
        setTimeLeftMs(remaining);
        if (remaining <= 0) {
          window.clearInterval(interval);
          finishTest(keystrokesRef.current);
        }
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [started, finished, mode, amount, finishTest]);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (disabled || finished || completedRef.current) return;

    // Block modifier shortcuts (Ctrl+V, Cmd+V, etc.)
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if (e.key.toLowerCase() === "v") e.preventDefault();
      return;
    }

    const key = e.key;
    const isAllowedKey = key === "Backspace" || key === " " || key.length === 1;
    if (!isAllowedKey) return;

    e.preventDefault();

    const now = performance.now();
    if (startPerfRef.current === null) {
      // Do not start timer on Backspace or Space before any character
      if (key === "Backspace" || key === " ") return;
      startPerfRef.current = now;
      setStarted(true);
    }

    const t = Math.max(0, Math.round(now - startPerfRef.current));
    const nextEvents = [...keystrokesRef.current, { k: key, t }];
    keystrokesRef.current = nextEvents;
    setKeystrokes(nextEvents);

    const nextReplay = replayKeystrokes(words, nextEvents, mode);
    if (nextReplay.finished) {
      finishTest(nextEvents);
    }
  }

  function preventClipboardOrDrop(
    e: ClipboardEvent<HTMLDivElement> | DragEvent<HTMLDivElement> | MouseEvent<HTMLDivElement>
  ) {
    e.preventDefault();
  }

  const liveWpm = useMemo(() => {
    if (!started || elapsedMs < 500) return 0;
    const preview = score(words, keystrokes, {
      mode: "words",
      amount,
    });
    return preview.wpm;
  }, [started, elapsedMs, words, keystrokes, amount]);

  const timeSecondsDisplay = Math.ceil(timeLeftMs / 1000);

  return (
    <div className="flex flex-col gap-5">
      {/* Top HUD */}
      <div className="flex items-center justify-between px-1 font-mono text-sm">
        <div className="flex items-center gap-6">
          {mode === "time" ? (
            <span className="text-2xl font-bold text-amber-400">
              {timeSecondsDisplay}s
            </span>
          ) : (
            <span className="text-2xl font-bold text-amber-400">
              {Math.min(replay.currentWordIndex + (replay.finished ? 1 : 0), words.length)}
              <span className="text-zinc-500">/{words.length}</span>
            </span>
          )}

          <span className="text-zinc-400">
            <span className="font-semibold text-zinc-200">{liveWpm}</span> WPM
          </span>
        </div>

        {allowRestart && (
          <button
            type="button"
            onClick={resetTest}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
          >
            Restart
          </button>
        )}
      </div>

      {/* Typing Canvas */}
      <div
        ref={containerRef}
        tabIndex={0}
        role="textbox"
        aria-label="Typing test area"
        onKeyDown={handleKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPaste={preventClipboardOrDrop}
        onCopy={preventClipboardOrDrop}
        onCut={preventClipboardOrDrop}
        onDrop={preventClipboardOrDrop}
        onContextMenu={preventClipboardOrDrop}
        onClick={() => containerRef.current?.focus()}
        className="relative max-h-56 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 font-mono text-xl leading-relaxed tracking-wide outline-none select-none focus:border-amber-400/70 sm:p-8 sm:text-2xl"
      >
        {!focused && !finished && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-950/75 backdrop-blur-[2px]">
            <span className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 font-sans text-sm font-medium text-zinc-200">
              Click here to focus and continue typing
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-x-3 gap-y-2">
          {words.map((word, wIdx) => {
            const typed = replay.typedWords[wIdx] ?? "";
            const isCurrent = wIdx === replay.currentWordIndex && !finished;
            const isPast = wIdx < replay.currentWordIndex;
            const hasWordError = isPast && typed !== word;
            const extraChars = typed.length > word.length ? typed.slice(word.length) : "";

            return (
              <span
                key={`${wIdx}-${word}`}
                ref={isCurrent ? activeWordRef : undefined}
                className={`inline-flex ${
                  hasWordError ? "underline decoration-red-500/70 decoration-2 underline-offset-4" : ""
                }`}
              >
                {word.split("").map((char, cIdx) => {
                  const typedChar = typed[cIdx];
                  const isCaretHere = isCurrent && cIdx === typed.length;

                  let colorClass = "text-zinc-500";
                  if (typedChar !== undefined) {
                    colorClass =
                      typedChar === char
                        ? "text-zinc-100"
                        : "text-red-400";
                  }

                  return (
                    <span
                      key={cIdx}
                      className={`relative ${colorClass} ${
                        isCaretHere
                          ? "before:absolute before:-left-[1px] before:top-1 before:bottom-1 before:w-[2px] before:animate-pulse before:bg-amber-400"
                          : ""
                      }`}
                    >
                      {char}
                    </span>
                  );
                })}

                {extraChars.split("").map((extra, eIdx) => (
                  <span key={`extra-${eIdx}`} className="text-red-500/80">
                    {extra}
                  </span>
                ))}

                {isCurrent && typed.length >= word.length && (
                  <span className="relative w-0 before:absolute before:left-0 before:top-1 before:bottom-1 before:w-[2px] before:animate-pulse before:bg-amber-400" />
                )}
              </span>
            );
          })}
        </div>
      </div>

      <p className="text-center text-xs text-zinc-500">
        {!started
          ? "Start typing to begin. Paste is disabled."
          : finished
            ? "Test complete!"
            : "Keep typing — press Space to advance to the next word."}
      </p>
    </div>
  );
}
