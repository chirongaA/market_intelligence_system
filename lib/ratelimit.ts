/**
 * Rate limiting using Upstash Redis.
 *
 * Why rate limiting?
 * Without it a single user (or a bot) could send hundreds of requests
 * per minute to your Gemini API route, exhausting your free-tier quota
 * in minutes and generating unexpected costs.
 *
 * How it works:
 * Each incoming request is identified by the authenticated user's Clerk
 * userId. We track how many requests that ID has made in a sliding window.
 * If the count exceeds the limit we return HTTP 429 (Too Many Requests).
 *
 * Limits applied:
 *   - Chat:         20 messages / minute  per user
 *   - Bond analyze: 10 requests / minute  per user
 *   - General API:  60 requests / minute  per user
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Lazily initialised so the module doesn't crash when env vars are absent
// during local dev without Upstash configured.
function makeRedis() {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }
  return new Redis({
    url:   process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
}

function makeLimiter(redis: Redis, requests: number, window: `${number} s` | `${number} m`) {
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, window),
    analytics: true,
    prefix: "ecobuzz",
  });
}

// Singleton instances
let _chatLimiter:   Ratelimit | null = null;
let _bondsLimiter:  Ratelimit | null = null;
let _generalLimiter: Ratelimit | null = null;

export function getChatLimiter()    { const r = makeRedis(); return r ? (_chatLimiter    ??= makeLimiter(r, 20, "1 m")) : null; }
export function getBondsLimiter()   { const r = makeRedis(); return r ? (_bondsLimiter   ??= makeLimiter(r, 10, "1 m")) : null; }
export function getGeneralLimiter() { const r = makeRedis(); return r ? (_generalLimiter ??= makeLimiter(r, 60, "1 m")) : null; }

/**
 * Helper to run a rate-limit check and return a structured result.
 * Pass the user's Clerk userId as the identifier.
 * Returns null if Upstash is not configured (graceful degradation).
 */
export async function checkRateLimit(
  limiter: Ratelimit | null,
  identifier: string
): Promise<{ allowed: boolean; remaining: number; reset: number } | null> {
  if (!limiter) return null; // Upstash not configured — allow all

  const { success, remaining, reset } = await limiter.limit(identifier);
  return { allowed: success, remaining, reset };
}
