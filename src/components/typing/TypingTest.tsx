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
import type { KeystrokeEvent } from "@/lib/db/schema";
import { score, type ScoreResult } from "@/lib/scoring";
import { generateChallengeWords } from "@/lib/words";
import {
  VisualKeyboard,
  type VisualKeyboardHandle,
} from "@/components/typing/VisualKeyboard";

export interface TypingTestProps {
  seed: string;
  mode: "time" | "words";
  amount: number;
  allowRestart?: boolean;
  disabled?: boolean;
  hideResultSummary?: boolean;
  onRestart?: () => void;
  onComplete: (keystrokes: KeystrokeEvent[], previewScore: ScoreResult) => void | Promise<void>;
}

const MAX_EXTRA_CHARS_PER_WORD = 12;

interface WordItemProps {
  word: string;
  typed: string;
  isCurrent: boolean;
  isPast: boolean;
  activeRef?: React.Ref<HTMLSpanElement>;
  caretTargetRef?: React.Ref<HTMLSpanElement>;
}

const WordItem = memo(function WordItem({
  word,
  typed,
  isCurrent,
  isPast,
  activeRef,
  caretTargetRef,
}: WordItemProps) {
  const hasWordError = isPast && typed !== word;
  const extraChars = typed.length > word.length ? typed.slice(word.length) : "";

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
          colorClass = typedChar === char ? "text-[#F2F1ED]" : "text-[#FF3B30]";
        }

        return (
          <span
            key={cIdx}
            ref={isCaretHere ? caretTargetRef : undefined}
            className={colorClass}
          >
            {char}
          </span>
        );
      })}

      {extraChars.split("").map((extra, eIdx) => {
        const isCaretHere =
          isCurrent && typed.length === word.length + eIdx;
        return (
          <span
            key={`extra-${eIdx}`}
            ref={isCaretHere ? caretTargetRef : undefined}
            className="text-[#FF3B30]/75"
          >
            {extra}
          </span>
        );
      })}

      {isCurrent && typed.length >= word.length && (
        <span
          ref={
            typed.length >= word.length + extraChars.length
              ? caretTargetRef
              : undefined
          }
          className="inline-block w-0"
        >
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
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [timeLeftMs, setTimeLeftMs] = useState<number>(
    mode === "time" ? amount * 1000 : 0
  );
  const [liveWpm, setLiveWpm] = useState(0);

  const startPerfRef = useRef<number | null>(null);
  const keystrokesRef = useRef<KeystrokeEvent[]>([]);
  const typedWordsRef = useRef<string[]>(words.map(() => ""));
  const currentWordIndexRef = useRef(0);
  const completedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const wordsWrapperRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLSpanElement>(null);
  const caretTargetRef = useRef<HTMLSpanElement>(null);
  const caretElRef = useRef<HTMLSpanElement>(null);
  const tabTimerRef = useRef<number | null>(null);
  const keyboardRef = useRef<VisualKeyboardHandle>(null);

  const finishTest = useCallback(
    (finalKeystrokes: KeystrokeEvent[]) => {
      if (completedRef.current) return;
      completedRef.current = true;
      const preview = score(words, finalKeystrokes, { mode, amount });
      setFinalResult(preview);
      setFinished(true);
      void onComplete(finalKeystrokes, preview);
    },
    [words, mode, amount, onComplete]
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
    completedRef.current = false;
    setTypedWords(empty);
    setCurrentWordIndex(0);
    setStarted(false);
    setFinished(false);
    setFinalResult(null);
    setTabArmed(false);
    setTimeLeftMs(mode === "time" ? amount * 1000 : 0);
    setLiveWpm(0);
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

  // Focus typing area on mount
  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  // Scroll active word into view when advancing words
  useEffect(() => {
    activeWordRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "auto",
    });
  }, [currentWordIndex]);

  // Measure target character position to glide the single caret smoothly via DOM ref (zero extra renders)
  const currentTypedWord = typedWords[currentWordIndex] ?? "";
  useLayoutEffect(() => {
    const wrapper = wordsWrapperRef.current;
    const target = caretTargetRef.current;
    const caret = caretElRef.current;
    if (!wrapper || !target || !caret) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const x = Math.round(targetRect.left - wrapperRect.left);
    const y = Math.round(targetRect.top - wrapperRect.top + 3);
    const height = Math.max(20, Math.round(targetRect.height - 6));

    caret.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    caret.style.height = `${height}px`;
  }, [currentWordIndex, currentTypedWord, finished]);

  // Timer + throttled live WPM update
  useEffect(() => {
    if (!started || finished) return;

    let tick = 0;
    const interval = window.setInterval(() => {
      if (startPerfRef.current === null) return;
      const elapsed = performance.now() - startPerfRef.current;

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
      if (tick % 2 === 0 && elapsed >= 500) {
        const preview = score(words, keystrokesRef.current, {
          mode: "words",
          amount,
        });
        setLiveWpm(preview.wpm);
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [started, finished, mode, amount, words, finishTest]);

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (disabled || finished || completedRef.current) return;

    // Handle Ctrl+Backspace / Alt+Backspace (Option+Backspace on macOS) to clear whole word
    if ((e.ctrlKey || e.altKey) && e.key === "Backspace") {
      e.preventDefault();
      keyboardRef.current?.pressKey(e.code, "correct");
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
      keyboardRef.current?.pressKey(e.code, "correct");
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
        keyboardRef.current?.pressKey(e.code, "wrong");
        return;
      }

      keyboardRef.current?.pressKey(
        e.code,
        currentTyped === expectedWord ? "correct" : "wrong"
      );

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
      keyboardRef.current?.pressKey(e.code, "wrong");
      return;
    }

    const isCorrectChar =
      currentTyped.length < expectedWord.length &&
      key === expectedWord[currentTyped.length];
    keyboardRef.current?.pressKey(e.code, isCorrectChar ? "correct" : "wrong");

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
      <div className="flex flex-col justify-between gap-6 rounded border border-[#2E302C] bg-[#1E201D] p-7 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E302C] pb-5">
          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              {mode === "time" ? `${amount}S TIME` : `${amount} WORDS`}
            </div>
            <h2 className="mt-1 font-display text-2xl tracking-wide text-[#F2F1ED]">
              RUN COMPLETE
            </h2>
          </div>

          {allowRestart && (
            <button
              type="button"
              onClick={resetTest}
              className="rounded bg-[#FF5500] px-5 py-2.5 font-mono text-xs font-bold tracking-[0.1em] text-[#191A18] uppercase transition-colors duration-80 hover:bg-[#ff6a1f]"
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
            <div className="mt-2 font-mono text-5xl font-bold text-[#FF5500] tabular-nums sm:text-6xl">
              {finalResult.wpm}
            </div>
          </div>

          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              ACCURACY
            </div>
            <div className="mt-2 font-mono text-5xl font-bold text-[#2EE59D] tabular-nums sm:text-6xl">
              {finalResult.accuracy}%
            </div>
          </div>

          <div>
            <div className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#91918E] uppercase">
              RAW WPM
            </div>
            <div className="mt-2 font-mono text-4xl font-semibold text-[#F2F1ED] tabular-nums">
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
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Top Telemetry HUD */}
      <div className="flex items-center justify-between px-1 font-mono text-sm">
        <div className="flex items-center gap-6 tabular-nums">
          {mode === "time" ? (
            <span className="text-2xl font-bold text-[#FF5500]">
              {timeSecondsDisplay}
            </span>
          ) : (
            <span className="text-2xl font-bold text-[#FF5500]">
              {Math.min(currentWordIndex + (finished ? 1 : 0), words.length)}
              <span className="text-[#91918E]">/{words.length}</span>
            </span>
          )}

          <span className="text-[#91918E]">
            <span className="font-semibold text-[#F2F1ED]">{liveWpm}</span> WPM
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowKeyboard((v) => !v);
              containerRef.current?.focus();
            }}
            className="hidden rounded border border-[#2E302C] bg-[#222420] px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#464744] md:inline-flex"
          >
            {showKeyboard ? "HIDE KEYBOARD" : "SHOW KEYBOARD"}
          </button>

          {allowRestart && (
            <button
              type="button"
              onClick={resetTest}
              className="rounded border border-[#2E302C] bg-[#222420] px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase transition-colors duration-80 hover:border-[#FF5500]"
            >
              RESTART
            </button>
          )}
        </div>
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
        className="relative max-h-[11.5rem] overflow-hidden rounded border border-[#2E302C] bg-[#1E201D] p-6 font-mono text-xl leading-[2.4rem] tracking-wide outline-none select-none focus:border-[#FF5500] sm:p-8 sm:text-[22px] sm:leading-[38px]"
      >
        {!focused && !finished && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#191A18]/90">
            <span className="rounded border border-[#464744] bg-[#222420] px-4 py-2 font-mono text-xs font-semibold tracking-[0.08em] text-[#F2F1ED] uppercase">
              CLICK TO FOCUS AND CONTINUE TYPING
            </span>
          </div>
        )}

        <div ref={wordsWrapperRef} className="relative flex flex-wrap gap-x-3 gap-y-1">
          {/* Smooth gliding caret */}
          {!finished && (
            <span
              ref={caretElRef}
              aria-hidden="true"
              style={{
                transform: "translate3d(0px, 4px, 0)",
                height: "28px",
              }}
              className={`pointer-events-none absolute top-0 left-0 w-[2.5px] rounded-xs bg-[#FF5500] transition-transform duration-80 ease-out will-change-transform ${
                !started ? "animate-pulse" : ""
              }`}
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
                caretTargetRef={isCurrent ? caretTargetRef : undefined}
              />
            );
          })}
        </div>
      </div>

      {showKeyboard && <VisualKeyboard ref={keyboardRef} />}

      <p className="text-center font-mono text-[11px] tracking-[0.08em] text-[#91918E] uppercase">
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
