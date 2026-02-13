// ============================================
// Rate Limiting for Edge Runtime (Middleware)
// ============================================

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

// In-memory store (works per-instance, suitable for Vercel/Edge)
// For distributed rate limiting, use Upstash Redis or similar
const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup old entries periodically
let lastCleanup = Date.now();
const CLEANUP_INTERVAL = 60 * 1000; // 1 minute

function cleanup(): void {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;

  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetAt) {
      rateLimitStore.delete(key);
    }
  }
  lastCleanup = now;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

/**
 * Check rate limit for a given identifier
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  cleanup();

  const now = Date.now();
  const entry = rateLimitStore.get(identifier);

  // No existing entry or window expired
  if (!entry || now > entry.resetAt) {
    const newEntry: RateLimitEntry = {
      count: 1,
      resetAt: now + config.windowMs,
    };
    rateLimitStore.set(identifier, newEntry);

    return {
      success: true,
      limit: config.limit,
      remaining: config.limit - 1,
      resetAt: newEntry.resetAt,
    };
  }

  // Within window
  if (entry.count >= config.limit) {
    return {
      success: false,
      limit: config.limit,
      remaining: 0,
      resetAt: entry.resetAt,
    };
  }

  // Increment count
  entry.count++;

  return {
    success: true,
    limit: config.limit,
    remaining: config.limit - entry.count,
    resetAt: entry.resetAt,
  };
}

/**
 * Get identifier from request (IP + optional user ID)
 */
export function getIdentifier(
  ip: string | null,
  userId?: string,
  endpoint?: string
): string {
  const parts = [ip || "unknown"];
  if (userId) parts.push(userId);
  if (endpoint) parts.push(endpoint);
  return parts.join(":");
}

// ============================================
// Rate Limit Presets
// ============================================

export const rateLimitPresets = {
  // General page views - very permissive
  pageView: {
    limit: 100,
    windowMs: 60 * 1000, // 100 requests per minute
  },

  // API endpoints - moderate
  api: {
    limit: 60,
    windowMs: 60 * 1000, // 60 requests per minute
  },

  // Write operations - more restrictive
  write: {
    limit: 30,
    windowMs: 60 * 1000, // 30 writes per minute
  },

  // Authentication - moderate (increased for development)
  auth: {
    limit: 20,
    windowMs: 15 * 60 * 1000, // 20 attempts per 15 minutes
  },

  // Password reset - very strict
  passwordReset: {
    limit: 3,
    windowMs: 60 * 60 * 1000, // 3 attempts per hour
  },

  // File uploads - moderate
  upload: {
    limit: 20,
    windowMs: 60 * 60 * 1000, // 20 uploads per hour
  },

  // Search queries - moderate
  search: {
    limit: 30,
    windowMs: 60 * 1000, // 30 searches per minute
  },

  // Bulk operations - strict
  bulk: {
    limit: 5,
    windowMs: 60 * 1000, // 5 bulk operations per minute
  },
};

// ============================================
// API Route Rate Limiter (for route handlers)
// ============================================

export interface RateLimitHeaders {
  "X-RateLimit-Limit": string;
  "X-RateLimit-Remaining": string;
  "X-RateLimit-Reset": string;
  "Retry-After"?: string;
}

/**
 * Get rate limit headers for response
 */
export function getRateLimitHeaders(result: RateLimitResult): RateLimitHeaders {
  const headers: RateLimitHeaders = {
    "X-RateLimit-Limit": result.limit.toString(),
    "X-RateLimit-Remaining": result.remaining.toString(),
    "X-RateLimit-Reset": Math.ceil(result.resetAt / 1000).toString(),
  };

  if (!result.success) {
    headers["Retry-After"] = Math.ceil(
      (result.resetAt - Date.now()) / 1000
    ).toString();
  }

  return headers;
}

/**
 * Create a rate limiter for API routes
 */
export function createApiRateLimiter(config: RateLimitConfig) {
  return {
    check: (request: Request): RateLimitResult => {
      const ip = getClientIp(request);
      const identifier = getIdentifier(ip, undefined, new URL(request.url).pathname);
      return checkRateLimit(identifier, config);
    },

    checkWithUser: (request: Request, userId: string): RateLimitResult => {
      const ip = getClientIp(request);
      const identifier = getIdentifier(ip, userId, new URL(request.url).pathname);
      return checkRateLimit(identifier, config);
    },
  };
}

/**
 * Extract client IP from request headers
 */
export function getClientIp(request: Request): string | null {
  // Check various headers that might contain the real IP
  const headers = request.headers;

  // Vercel/Cloudflare
  const cfConnectingIp = headers.get("cf-connecting-ip");
  if (cfConnectingIp) return cfConnectingIp;

  // Standard proxy header
  const xForwardedFor = headers.get("x-forwarded-for");
  if (xForwardedFor) {
    return xForwardedFor.split(",")[0].trim();
  }

  // Real IP header
  const xRealIp = headers.get("x-real-ip");
  if (xRealIp) return xRealIp;

  return null;
}

// ============================================
// Sliding Window Rate Limiter (more accurate)
// ============================================

interface SlidingWindowEntry {
  timestamps: number[];
}

const slidingWindowStore = new Map<string, SlidingWindowEntry>();

export function checkSlidingWindowRateLimit(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - config.windowMs;

  let entry = slidingWindowStore.get(identifier);

  if (!entry) {
    entry = { timestamps: [] };
    slidingWindowStore.set(identifier, entry);
  }

  // Remove timestamps outside the window
  entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

  // Check if over limit
  if (entry.timestamps.length >= config.limit) {
    const oldestInWindow = entry.timestamps[0];
    return {
      success: false,
      limit: config.limit,
      remaining: 0,
      resetAt: oldestInWindow + config.windowMs,
    };
  }

  // Add current timestamp
  entry.timestamps.push(now);

  return {
    success: true,
    limit: config.limit,
    remaining: config.limit - entry.timestamps.length,
    resetAt: now + config.windowMs,
  };
}
