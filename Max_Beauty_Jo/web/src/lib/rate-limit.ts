// Fixed-window rate limiter kept in memory. Good enough for a single Next.js instance;
// behind several instances, swap the Map for a shared store (Redis/Upstash) with the same interface.

export interface RateLimiter {
  /** true when the call is allowed (and counted) */
  hit(key: string, now?: number): boolean;
}

export function createRateLimiter({ limit, windowMs, maxKeys = 10_000 }: { limit: number; windowMs: number; maxKeys?: number }): RateLimiter {
  const hits = new Map<string, { start: number; count: number }>();
  return {
    hit(key, now = Date.now()) {
      const h = hits.get(key);
      if (!h || now - h.start >= windowMs) {
        if (hits.size >= maxKeys) {
          // drop expired windows; if still full, drop the oldest entry
          for (const [k, v] of hits) if (now - v.start >= windowMs) hits.delete(k);
          if (hits.size >= maxKeys) hits.delete(hits.keys().next().value!);
        }
        hits.set(key, { start: now, count: 1 });
        return true;
      }
      if (h.count >= limit) return false;
      h.count++;
      return true;
    },
  };
}

/**
 * Client address for rate limiting. X-Forwarded-For can be written by the client, so its first entry is not trusted:
 * each trusted proxy appends the address it saw, and we take the entry added by the outermost trusted one.
 * `hops` = number of trusted proxies in front of Next (TRUSTED_PROXY_HOPS, default 1). 0 = no proxy: one shared bucket.
 */
export function clientIp(headers: Headers, hops = Number(process.env.TRUSTED_PROXY_HOPS ?? 1)): string {
  if (!hops) return "direct";
  const list = (headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (list.length) return list[Math.max(0, list.length - hops)];
  return headers.get("x-real-ip")?.trim() || "unknown";
}
