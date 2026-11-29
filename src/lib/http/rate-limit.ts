import type { NextRequest } from "next/server";

export class RateLimitExceededError extends Error {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super("Too many requests. Please wait before retrying.");
    this.retryAfterSeconds = Math.max(1, retryAfterSeconds);
  }
}

interface BucketState {
  timestamps: number[];
}

const globalLimiter = globalThis as unknown as {
  __vaanidocRateBuckets?: Map<string, BucketState>;
};

function getBuckets(): Map<string, BucketState> {
  if (!globalLimiter.__vaanidocRateBuckets) {
    globalLimiter.__vaanidocRateBuckets = new Map();
  }
  return globalLimiter.__vaanidocRateBuckets;
}

export function getClientIdentifier(req: NextRequest): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "local-client";
}

/**
 * Sliding-window per-process rate guard against brute force and API resource abuse (OWASP API4).
 */
export function enforceRateLimit(
  req: NextRequest,
  bucketName: string,
  maxRequests: number,
  windowMs: number
): void {
  const clientKey = `${bucketName}:${getClientIdentifier(req)}`;
  const now = Date.now();
  const cutoff = now - windowMs;
  const buckets = getBuckets();
  const state = buckets.get(clientKey) ?? { timestamps: [] };
  state.timestamps = state.timestamps.filter((t) => t > cutoff);

  if (state.timestamps.length >= maxRequests) {
    const oldest = state.timestamps[0] ?? now;
    const retryAfter = Math.ceil((oldest + windowMs - now) / 1000);
    buckets.set(clientKey, state);
    throw new RateLimitExceededError(retryAfter);
  }

  state.timestamps.push(now);
  buckets.set(clientKey, state);

  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      if (v.timestamps.every((t) => t <= cutoff)) buckets.delete(k);
    }
  }
}

export function resetRateLimiterForTests(): void {
  getBuckets().clear();
}
