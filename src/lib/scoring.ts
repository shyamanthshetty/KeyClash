import type { KeystrokeEvent } from "@/lib/db/schema";

export type FlagReason =
  | "inhuman_wpm"
  | "robotic_timing"
  | "invalid_timestamps"
  | "duration_mismatch";

export interface ScoreOptions {
  mode: "time" | "words";
  amount: number;
}

export interface ScoreResult {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  totalTypedChars: number;
  elapsedMs: number;
  missedLetters: Record<string, number>;
  flagged: boolean;
  flagReasons: FlagReason[];
}

export interface TypingReplayState {
  typedWords: string[];
  currentWordIndex: number;
  correctKeypresses: number;
  totalKeypresses: number;
  missedLetters: Record<string, number>;
  finished: boolean;
}

const MAX_EXTRA_CHARS_PER_WORD = 12;

/**
 * Pure state-machine replay of keystrokes against expected words.
 * Shared by both the client TypingTest UI and server-side score() verification.
 */
export function replayKeystrokes(
  expectedWords: string[],
  keystrokes: KeystrokeEvent[],
  mode: "time" | "words"
): TypingReplayState {
  const typedWords: string[] = expectedWords.map(() => "");
  let currentWordIndex = 0;
  let correctKeypresses = 0;
  let totalKeypresses = 0;
  const missedLetters: Record<string, number> = {};
  let finished = false;

  for (const event of keystrokes) {
    if (finished || currentWordIndex >= expectedWords.length) break;

    const key = event.k;
    const expectedWord = expectedWords[currentWordIndex];
    const currentTyped = typedWords[currentWordIndex];

    if (key === "CtrlBackspace") {
      if (currentTyped.length > 0) {
        typedWords[currentWordIndex] = "";
      } else if (currentWordIndex > 0) {
        const prevIndex = currentWordIndex - 1;
        if (typedWords[prevIndex] !== expectedWords[prevIndex]) {
          currentWordIndex = prevIndex;
          typedWords[prevIndex] = "";
        }
      }
      continue;
    }

    if (key === "Backspace") {
      if (currentTyped.length > 0) {
        typedWords[currentWordIndex] = currentTyped.slice(0, -1);
      } else if (currentWordIndex > 0) {
        const prevIndex = currentWordIndex - 1;
        if (typedWords[prevIndex] !== expectedWords[prevIndex]) {
          currentWordIndex = prevIndex;
        }
      }
      continue;
    }

    if (key === " ") {
      // Only advance when at least 1 character has been typed for the current word
      if (currentTyped.length === 0) continue;

      totalKeypresses++;
      if (currentTyped === expectedWord) {
        correctKeypresses++;
      }

      if (currentWordIndex === expectedWords.length - 1) {
        finished = true;
      } else {
        currentWordIndex++;
      }
      continue;
    }

    // Single printable character
    if (key.length === 1) {
      if (currentTyped.length >= expectedWord.length + MAX_EXTRA_CHARS_PER_WORD) {
        continue;
      }

      const charPos = currentTyped.length;
      typedWords[currentWordIndex] = currentTyped + key;
      totalKeypresses++;

      if (charPos < expectedWord.length && key === expectedWord[charPos]) {
        correctKeypresses++;
      } else if (charPos < expectedWord.length) {
        const expectedChar = expectedWord[charPos].toLowerCase();
        missedLetters[expectedChar] = (missedLetters[expectedChar] ?? 0) + 1;
      }

      // In words mode, completing the final word's last character accurately finishes the test
      if (
        mode === "words" &&
        currentWordIndex === expectedWords.length - 1 &&
        typedWords[currentWordIndex] === expectedWord
      ) {
        finished = true;
      }
    }
  }

  return {
    typedWords,
    currentWordIndex,
    correctKeypresses,
    totalKeypresses,
    missedLetters,
    finished,
  };
}

function computeStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance =
    values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Pure scoring and anti-cheat evaluation function.
 */
export function score(
  expectedWords: string[],
  keystrokes: KeystrokeEvent[],
  options: ScoreOptions
): ScoreResult {
  const flagReasons: FlagReason[] = [];

  if (keystrokes.length === 0) {
    return {
      wpm: 0,
      rawWpm: 0,
      accuracy: 0,
      correctChars: 0,
      totalTypedChars: 0,
      elapsedMs: options.mode === "time" ? options.amount * 1000 : 0,
      missedLetters: {},
      flagged: false,
      flagReasons: [],
    };
  }

  // Validate monotonic non-negative timestamps and compute inter-keystroke intervals
  const intervals: number[] = [];
  let hasInvalidTimestamps = false;

  for (let i = 0; i < keystrokes.length; i++) {
    const t = keystrokes[i].t;
    if (!Number.isFinite(t) || t < 0) {
      hasInvalidTimestamps = true;
      break;
    }
    if (i > 0) {
      const delta = t - keystrokes[i - 1].t;
      if (delta < 0) {
        hasInvalidTimestamps = true;
        break;
      }
      intervals.push(delta);
    }
  }

  if (hasInvalidTimestamps) {
    flagReasons.push("invalid_timestamps");
  }

  const state = replayKeystrokes(expectedWords, keystrokes, options.mode);

  // Count correct characters across all attempted words
  let correctChars = 0;
  const lastAttemptedIndex = Math.min(state.currentWordIndex, expectedWords.length - 1);

  for (let w = 0; w <= lastAttemptedIndex; w++) {
    const expected = expectedWords[w];
    const typed = state.typedWords[w];
    if (typed.length === 0 && w === lastAttemptedIndex) continue;

    if (typed === expected) {
      correctChars += expected.length;
      if (w < state.currentWordIndex) {
        correctChars += 1; // space after completed word
      }
    } else {
      const len = Math.min(expected.length, typed.length);
      for (let c = 0; c < len; c++) {
        if (typed[c] === expected[c]) {
          correctChars++;
        }
      }
    }
  }

  const firstT = keystrokes[0].t;
  const lastT = keystrokes[keystrokes.length - 1].t;
  const rawSpanMs = Math.max(0, lastT - firstT);

  const elapsedMs =
    options.mode === "time"
      ? options.amount * 1000
      : Math.max(rawSpanMs, 100);

  const elapsedMinutes = elapsedMs / 60000;
  const wpm = elapsedMinutes > 0 ? Math.round(correctChars / 5 / elapsedMinutes) : 0;
  const rawWpm =
    elapsedMinutes > 0
      ? Math.round(state.totalKeypresses / 5 / elapsedMinutes)
      : 0;

  const accuracy =
    state.totalKeypresses > 0
      ? Number(((state.correctKeypresses / state.totalKeypresses) * 100).toFixed(1))
      : 0;

  // Anti-cheat heuristics
  if (wpm > 220) {
    flagReasons.push("inhuman_wpm");
  }

  if (intervals.length >= 20) {
    const stdDev = computeStdDev(intervals);
    if (stdDev < 8) {
      flagReasons.push("robotic_timing");
    }
  }

  if (options.mode === "words" && rawSpanMs < 1000 && expectedWords.length >= 10) {
    flagReasons.push("duration_mismatch");
  }

  if (options.mode === "time" && lastT > options.amount * 1000 + 2500) {
    flagReasons.push("duration_mismatch");
  }

  return {
    wpm,
    rawWpm,
    accuracy,
    correctChars,
    totalTypedChars: state.totalKeypresses,
    elapsedMs,
    missedLetters: state.missedLetters,
    flagged: flagReasons.length > 0,
    flagReasons,
  };
}
