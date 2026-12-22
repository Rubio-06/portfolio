const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_KEYS = 10_000;

// In memory: enough for a single container, reset on every deployment.
const hits = new Map<string, number[]>();

export const isRateLimited = (key: string, now = Date.now()): boolean => {
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) return true;
  if (hits.size >= MAX_KEYS) hits.clear();
  hits.set(key, [...recent, now]);
  return false;
};
