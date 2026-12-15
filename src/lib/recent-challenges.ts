export interface RecentChallengeItem {
  token: string;
  title: string;
  displayName: string;
  format: string;
  visitedAt: string;
}

const STORAGE_KEY = "keyclash_recent_challenges";
const MAX_RECENT = 5;
const EMPTY_LIST: RecentChallengeItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: RecentChallengeItem[] = EMPTY_LIST;

export function getRecentChallengesSnapshot(): RecentChallengeItem[] {
  if (typeof window === "undefined") return EMPTY_LIST;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_LIST;
      return EMPTY_LIST;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedParsed = Array.isArray(parsed) ? (parsed as RecentChallengeItem[]) : EMPTY_LIST;
    return cachedParsed;
  } catch {
    return EMPTY_LIST;
  }
}

export function getRecentChallengesServerSnapshot(): RecentChallengeItem[] {
  return EMPTY_LIST;
}

export function subscribeRecentChallenges(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener("keyclash-recent-updated", handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener("keyclash-recent-updated", handler);
  };
}

export function saveRecentChallenge(item: Omit<RecentChallengeItem, "visitedAt">) {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentChallengesSnapshot().filter(
      (entry) => entry.token !== item.token
    );
    const next: RecentChallengeItem[] = [
      { ...item, visitedAt: new Date().toISOString() },
      ...existing,
    ].slice(0, MAX_RECENT);
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = next;
    window.dispatchEvent(new Event("keyclash-recent-updated"));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
