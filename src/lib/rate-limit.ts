const HOUR = 3_600_000;

/** Counts requests per key in this server process. Several instances each keep their own count. */
export function createLimiter(limit: number) {
  const seen = new Map<string, number[]>();
  return (key: string, now: number): boolean => {
    if (seen.size > 10_000) for (const [k, times] of seen) if (now - times.at(-1)! > HOUR) seen.delete(k);
    const recent = (seen.get(key) ?? []).filter((t) => now - t < HOUR);
    if (recent.length >= limit) return false;
    seen.set(key, [...recent, now]);
    return true;
  };
}
