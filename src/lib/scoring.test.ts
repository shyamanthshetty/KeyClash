import { describe, expect, it } from "vitest";
import type { KeystrokeEvent } from "@/lib/db/schema";
import { score } from "@/lib/scoring";
import { generateChallengeWords, generateWords, getAttemptSeed } from "@/lib/words";

function buildHumanKeystrokes(
  words: string[],
  baseIntervalMs = 130,
  jitterMs = 25
): KeystrokeEvent[] {
  const events: KeystrokeEvent[] = [];
  let t = 0;

  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    for (let c = 0; c < word.length; c++) {
      // Alternate jitter so stdDev is > 8ms (human-like)
      const delta = baseIntervalMs + ((w + c) % 2 === 0 ? jitterMs : -jitterMs);
      if (events.length > 0) t += delta;
      events.push({ k: word[c], t });
    }
    if (w < words.length - 1) {
      t += baseIntervalMs;
      events.push({ k: " ", t });
    }
  }

  return events;
}

describe("generateWords", () => {
  it("produces identical sequences for the same seed", () => {
    const a = generateWords("seed-alpha", 30);
    const b = generateWords("seed-alpha", 30);
    const c = generateWords("seed-beta", 30);

    expect(a).toEqual(b);
    expect(a).toHaveLength(30);
    expect(a).not.toEqual(c);
  });

  it("generates exact count in words mode and generous buffer in time mode", () => {
    expect(generateChallengeWords("s1", "words", 25)).toHaveLength(25);
    expect(generateChallengeWords("s1", "time", 60).length).toBeGreaterThanOrEqual(250);
  });

  it("derives distinct per-attempt seeds that stay identical across contestants", () => {
    const a1 = generateWords(getAttemptSeed("challenge-seed", 1), 20);
    const a2 = generateWords(getAttemptSeed("challenge-seed", 2), 20);
    const b1 = generateWords(getAttemptSeed("challenge-seed", 1), 20);

    expect(a1).toEqual(b1);
    expect(a1).not.toEqual(a2);
  });
});

describe("score", () => {
  it("returns zeroed metrics for empty keystrokes", () => {
    const result = score(["the", "quick", "fox"], [], { mode: "words", amount: 3 });
    expect(result.wpm).toBe(0);
    expect(result.rawWpm).toBe(0);
    expect(result.accuracy).toBe(0);
    expect(result.missedLetters).toEqual({});
    expect(result.flagged).toBe(false);
  });

  it("scores a clean human words-mode run accurately without flags", () => {
    const words = ["the", "time", "world", "people", "work", "first", "after", "great", "place", "right"];
    const keystrokes = buildHumanKeystrokes(words, 140, 30);

    const result = score(words, keystrokes, { mode: "words", amount: 10 });
    expect(result.accuracy).toBe(100);
    expect(result.wpm).toBeGreaterThan(60);
    expect(result.wpm).toBeLessThan(130);
    expect(result.rawWpm).toBe(result.wpm);
    expect(result.flagged).toBe(false);
    expect(result.flagReasons).toEqual([]);
  });

  it("handles Backspace corrections: WPM reflects corrected text, accuracy reflects mistakes", () => {
    const words = ["the", "cat"];
    const keystrokes: KeystrokeEvent[] = [
      { k: "t", t: 0 },
      { k: "x", t: 120 }, // mistake
      { k: "Backspace", t: 280 },
      { k: "h", t: 410 },
      { k: "e", t: 550 },
      { k: " ", t: 690 },
      { k: "c", t: 840 },
      { k: "a", t: 970 },
      { k: "t", t: 1120 },
    ];

    const result = score(words, keystrokes, { mode: "words", amount: 2 });
    // 7 correct chars ("the" + " " + "cat"), 8 total non-backspace keypresses (1 mistake)
    expect(result.correctChars).toBe(7);
    expect(result.accuracy).toBe(87.5);
    expect(result.missedLetters).toEqual({ h: 1 });
    expect(result.rawWpm).toBeGreaterThanOrEqual(result.wpm);
  });

  it("handles CtrlBackspace by clearing the current word", () => {
    const words = ["the", "cat"];
    const keystrokes: KeystrokeEvent[] = [
      { k: "w", t: 0 },
      { k: "r", t: 100 },
      { k: "o", t: 200 },
      { k: "CtrlBackspace", t: 350 },
      { k: "t", t: 500 },
      { k: "h", t: 620 },
      { k: "e", t: 740 },
      { k: " ", t: 880 },
      { k: "c", t: 1020 },
      { k: "a", t: 1140 },
      { k: "t", t: 1260 },
    ];

    const result = score(words, keystrokes, { mode: "words", amount: 2 });
    expect(result.correctChars).toBe(7);
    expect(result.flagged).toBe(false);
  });

  it("flags inhuman WPM (> 220)", () => {
    const words = generateWords("fast-seed", 25);
    // 15ms per keystroke with jitter => ~800 WPM
    const keystrokes = buildHumanKeystrokes(words, 15, 10);

    const result = score(words, keystrokes, { mode: "words", amount: 25 });
    expect(result.flagged).toBe(true);
    expect(result.flagReasons).toContain("inhuman_wpm");
  });

  it("flags robotic timing (near-zero variance)", () => {
    const words = generateWords("robot-seed", 15);
    const keystrokes = buildHumanKeystrokes(words, 120, 0); // constant 120ms

    const result = score(words, keystrokes, { mode: "words", amount: 15 });
    expect(result.flagged).toBe(true);
    expect(result.flagReasons).toContain("robotic_timing");
  });

  it("flags non-monotonic or negative timestamps", () => {
    const words = ["the", "end"];
    const keystrokes: KeystrokeEvent[] = [
      { k: "t", t: 0 },
      { k: "h", t: 100 },
      { k: "e", t: 50 }, // goes backwards
    ];

    const result = score(words, keystrokes, { mode: "words", amount: 2 });
    expect(result.flagged).toBe(true);
    expect(result.flagReasons).toContain("invalid_timestamps");
  });

  it("flags duration mismatch in time mode when timestamps exceed duration", () => {
    const words = generateWords("time-seed", 250);
    const keystrokes: KeystrokeEvent[] = [
      { k: "t", t: 0 },
      { k: "h", t: 150 },
      { k: "e", t: 20000 }, // 20s for a 15s test
    ];

    const result = score(words, keystrokes, { mode: "time", amount: 15 });
    expect(result.flagged).toBe(true);
    expect(result.flagReasons).toContain("duration_mismatch");
  });
});
