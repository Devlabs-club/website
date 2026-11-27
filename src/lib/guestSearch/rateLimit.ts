type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_PER_WINDOW = 8;

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export function checkGuestSearchRateLimit(key: string, max = MAX_PER_WINDOW): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true };
  }
  if (existing.count >= max) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  buckets.set(key, existing);
  return { ok: true };
}

export function hashIp(ip: string | null | undefined): string {
  const raw = String(ip || 'unknown').trim() || 'unknown';
  // Lightweight non-crypto fingerprint for rate-limit keys (not for security secrets).
  let h = 0;
  for (let i = 0; i < raw.length; i += 1) h = (h * 31 + raw.charCodeAt(i)) >>> 0;
  return `ip_${h.toString(16)}`;
}
