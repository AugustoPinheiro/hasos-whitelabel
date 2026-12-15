import { timingSafeEqual } from "node:crypto";

/** Constant-time string comparison (secrets, tokens). */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Small in-memory rate limiter (per server instance): at most `limit` hits per
 * `windowMs` for a key such as "login:1.2.3.4". Enough to stop password
 * guessing and payment spam on a single server; put a shared store (Redis) in
 * front if you run several instances.
 */
const hits = new Map<string, number[]>();

export function rateLimited(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  return recent.length > limit;
}

/** Client IP behind a proxy (first X-Forwarded-For hop), for rate limiting only. */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "local";
}

/**
 * Same-origin check for state-changing API calls made with the session cookie:
 * a browser always sends Origin on POST, and it must be this site.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
