import seedrandom from "seedrandom";

/**
 * Curated list of 240 common English words (Monkeytype-style lowercase).
 */
export const ENGLISH_WORDS = [
  "the", "be", "of", "and", "a", "to", "in", "he", "have", "it",
  "that", "for", "they", "with", "as", "not", "on", "she", "at", "by",
  "this", "we", "you", "do", "but", "from", "or", "which", "one", "would",
  "all", "will", "there", "say", "who", "make", "when", "can", "more", "if",
  "no", "man", "out", "other", "so", "what", "time", "up", "go", "about",
  "than", "into", "could", "state", "only", "new", "year", "some", "take", "come",
  "these", "know", "see", "use", "get", "like", "then", "first", "any", "work",
  "now", "may", "such", "give", "over", "think", "most", "even", "find", "day",
  "also", "after", "way", "many", "must", "look", "before", "great", "back", "through",
  "long", "where", "much", "should", "well", "people", "down", "own", "just", "because",
  "good", "each", "those", "feel", "seem", "how", "high", "too", "place", "little",
  "world", "very", "still", "nation", "hand", "old", "life", "tell", "write", "become",
  "here", "show", "house", "both", "between", "need", "mean", "call", "develop", "under",
  "last", "right", "move", "thing", "general", "school", "never", "same", "another", "begin",
  "while", "number", "part", "turn", "real", "leave", "might", "want", "point", "form",
  "off", "child", "few", "small", "since", "against", "ask", "late", "home", "interest",
  "large", "person", "end", "open", "public", "follow", "during", "present", "without", "again",
  "hold", "govern", "around", "possible", "head", "consider", "word", "program", "problem", "however",
  "lead", "system", "set", "order", "eye", "plan", "run", "keep", "face", "fact",
  "group", "play", "stand", "increase", "early", "course", "change", "help", "line", "city",
  "put", "close", "case", "force", "meet", "once", "water", "upon", "war", "build",
  "hear", "light", "unite", "live", "every", "country", "bring", "center", "let", "side",
  "try", "provide", "continue", "name", "certain", "power", "pay", "result", "question", "study",
  "woman", "member", "until", "far", "night", "always", "service", "away", "report", "something",
] as const;

/**
 * Derives a deterministic seed for a specific attempt number within a challenge.
 * Each attempt gets a different word sequence for the same invitee, while every
 * contestant gets the exact same sequence on their Nth attempt.
 */
export function getAttemptSeed(
  challengeSeed: string,
  attemptNumber: number
): string {
  return `${challengeSeed}:attempt:${attemptNumber}`;
}

/**
 * Deterministically generates `count` words from a given seed using seedrandom.
 */
export function generateWords(seed: string, count: number): string[] {
  const rng = seedrandom(seed);
  const words: string[] = [];

  for (let i = 0; i < count; i++) {
    const index = Math.floor(rng() * ENGLISH_WORDS.length);
    words.push(ENGLISH_WORDS[index]);
  }

  return words;
}

/**
 * Generates the deterministic word list for a challenge.
 * Time mode uses a generous buffer so fast typists never run out of words.
 */
export function generateChallengeWords(
  seed: string,
  mode: "time" | "words",
  amount: number
): string[] {
  const count = mode === "words" ? amount : Math.max(250, Math.ceil(amount * 5));
  return generateWords(seed, count);
}
