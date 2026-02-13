/**
 * @jest-environment node
 */

import {
  checkRateLimit,
  getIdentifier,
  getRateLimitHeaders,
  rateLimitPresets,
  checkSlidingWindowRateLimit,
} from "@/lib/rate-limit";

describe("Rate Limiting", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("checkRateLimit", () => {
    it("should allow requests under the limit", () => {
      const config = { limit: 5, windowMs: 60000 };

      for (let i = 0; i < 5; i++) {
        const result = checkRateLimit(`test-${Date.now()}`, config);
        expect(result.success).toBe(true);
      }
    });

    it("should block requests over the limit", () => {
      const config = { limit: 3, windowMs: 60000 };
      const identifier = "test-user";

      // Use up the limit
      for (let i = 0; i < 3; i++) {
        checkRateLimit(identifier, config);
      }

      // This should be blocked
      const result = checkRateLimit(identifier, config);
      expect(result.success).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it("should reset after the window expires", () => {
      const config = { limit: 2, windowMs: 1000 };
      const identifier = "test-user-reset";

      // Use up the limit
      checkRateLimit(identifier, config);
      checkRateLimit(identifier, config);

      // Should be blocked
      expect(checkRateLimit(identifier, config).success).toBe(false);

      // Advance time past the window
      jest.advanceTimersByTime(1100);

      // Should be allowed again
      const result = checkRateLimit(identifier, config);
      expect(result.success).toBe(true);
      expect(result.remaining).toBe(1);
    });

    it("should track remaining requests correctly", () => {
      const config = { limit: 5, windowMs: 60000 };
      const identifier = "test-remaining";

      const result1 = checkRateLimit(identifier, config);
      expect(result1.remaining).toBe(4);

      const result2 = checkRateLimit(identifier, config);
      expect(result2.remaining).toBe(3);

      const result3 = checkRateLimit(identifier, config);
      expect(result3.remaining).toBe(2);
    });

    it("should return correct reset time", () => {
      const config = { limit: 5, windowMs: 60000 };
      const identifier = "test-reset-time";
      const now = Date.now();

      const result = checkRateLimit(identifier, config);

      expect(result.resetAt).toBeGreaterThanOrEqual(now);
      expect(result.resetAt).toBeLessThanOrEqual(now + config.windowMs + 100);
    });
  });

  describe("getIdentifier", () => {
    it("should create identifier from IP only", () => {
      const identifier = getIdentifier("192.168.1.1");
      expect(identifier).toBe("192.168.1.1");
    });

    it("should create identifier from IP and user ID", () => {
      const identifier = getIdentifier("192.168.1.1", "user-123");
      expect(identifier).toBe("192.168.1.1:user-123");
    });

    it("should create identifier from IP, user ID, and endpoint", () => {
      const identifier = getIdentifier("192.168.1.1", "user-123", "/api/tasks");
      expect(identifier).toBe("192.168.1.1:user-123:/api/tasks");
    });

    it("should handle null IP", () => {
      const identifier = getIdentifier(null);
      expect(identifier).toBe("unknown");
    });

    it("should handle undefined user ID", () => {
      const identifier = getIdentifier("192.168.1.1", undefined, "/api/tasks");
      expect(identifier).toBe("192.168.1.1:/api/tasks");
    });
  });

  describe("getRateLimitHeaders", () => {
    it("should return correct headers for successful request", () => {
      const result = {
        success: true,
        limit: 100,
        remaining: 99,
        resetAt: Date.now() + 60000,
      };

      const headers = getRateLimitHeaders(result);

      expect(headers["X-RateLimit-Limit"]).toBe("100");
      expect(headers["X-RateLimit-Remaining"]).toBe("99");
      expect(headers["X-RateLimit-Reset"]).toBeDefined();
      expect(headers["Retry-After"]).toBeUndefined();
    });

    it("should include Retry-After header for blocked request", () => {
      const resetAt = Date.now() + 30000;
      const result = {
        success: false,
        limit: 100,
        remaining: 0,
        resetAt,
      };

      const headers = getRateLimitHeaders(result);

      expect(headers["Retry-After"]).toBeDefined();
      expect(parseInt(headers["Retry-After"]!)).toBeGreaterThan(0);
    });
  });

  describe("rateLimitPresets", () => {
    it("should have auth preset with strict limits", () => {
      expect(rateLimitPresets.auth.limit).toBe(5);
      expect(rateLimitPresets.auth.windowMs).toBe(15 * 60 * 1000);
    });

    it("should have pageView preset with permissive limits", () => {
      expect(rateLimitPresets.pageView.limit).toBe(100);
      expect(rateLimitPresets.pageView.windowMs).toBe(60 * 1000);
    });

    it("should have api preset with moderate limits", () => {
      expect(rateLimitPresets.api.limit).toBe(60);
      expect(rateLimitPresets.api.windowMs).toBe(60 * 1000);
    });

    it("should have write preset more restrictive than read", () => {
      expect(rateLimitPresets.write.limit).toBeLessThan(rateLimitPresets.api.limit);
    });
  });

  describe("checkSlidingWindowRateLimit", () => {
    it("should allow requests under the limit", () => {
      const config = { limit: 5, windowMs: 60000 };

      for (let i = 0; i < 5; i++) {
        const result = checkSlidingWindowRateLimit(`sliding-${Date.now()}-${i}`, config);
        expect(result.success).toBe(true);
      }
    });

    it("should block requests over the limit", () => {
      const config = { limit: 3, windowMs: 60000 };
      const identifier = "sliding-test";

      for (let i = 0; i < 3; i++) {
        checkSlidingWindowRateLimit(identifier, config);
      }

      const result = checkSlidingWindowRateLimit(identifier, config);
      expect(result.success).toBe(false);
    });

    it("should slide the window correctly", () => {
      const config = { limit: 3, windowMs: 10000 };
      const identifier = "sliding-window-test";

      // Make 3 requests
      checkSlidingWindowRateLimit(identifier, config);
      jest.advanceTimersByTime(3000);
      checkSlidingWindowRateLimit(identifier, config);
      jest.advanceTimersByTime(3000);
      checkSlidingWindowRateLimit(identifier, config);

      // Should be blocked
      expect(checkSlidingWindowRateLimit(identifier, config).success).toBe(false);

      // Advance past the first request's window
      jest.advanceTimersByTime(5000);

      // First request should have expired, so this should succeed
      const result = checkSlidingWindowRateLimit(identifier, config);
      expect(result.success).toBe(true);
    });
  });
});

describe("Rate Limiting Edge Cases", () => {
  it("should handle rapid sequential requests", () => {
    const config = { limit: 10, windowMs: 1000 };
    const identifier = "rapid-test";

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < 15; i++) {
      const result = checkRateLimit(identifier, config);
      if (result.success) {
        successCount++;
      } else {
        failCount++;
      }
    }

    expect(successCount).toBe(10);
    expect(failCount).toBe(5);
  });

  it("should isolate rate limits per identifier", () => {
    const config = { limit: 2, windowMs: 60000 };

    // User 1 uses up their limit
    checkRateLimit("user-1", config);
    checkRateLimit("user-1", config);
    expect(checkRateLimit("user-1", config).success).toBe(false);

    // User 2 should still have their full limit
    expect(checkRateLimit("user-2", config).success).toBe(true);
    expect(checkRateLimit("user-2", config).success).toBe(true);
    expect(checkRateLimit("user-2", config).success).toBe(false);
  });

  it("should handle very long windows", () => {
    const config = { limit: 100, windowMs: 24 * 60 * 60 * 1000 }; // 24 hours
    const identifier = "long-window-test";

    const result = checkRateLimit(identifier, config);
    expect(result.success).toBe(true);
    expect(result.resetAt).toBeGreaterThan(Date.now());
  });

  it("should handle limit of 1", () => {
    const config = { limit: 1, windowMs: 60000 };
    const identifier = "single-limit-test";

    const first = checkRateLimit(identifier, config);
    expect(first.success).toBe(true);
    expect(first.remaining).toBe(0);

    const second = checkRateLimit(identifier, config);
    expect(second.success).toBe(false);
  });
});
