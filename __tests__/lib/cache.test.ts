/**
 * @jest-environment jsdom
 */

import { queryCache, cacheKeys, cacheTTL, persistentCache } from "@/lib/cache";

describe("QueryCache", () => {
  beforeEach(() => {
    queryCache.clear();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("basic operations", () => {
    it("should set and get cache entries", () => {
      queryCache.set("test-key", { data: "test" });

      const entry = queryCache.get("test-key");
      expect(entry).not.toBeNull();
      expect(entry?.data).toEqual({ data: "test" });
    });

    it("should return null for non-existent keys", () => {
      const entry = queryCache.get("non-existent");
      expect(entry).toBeNull();
    });

    it("should invalidate cache entries", () => {
      queryCache.set("test-key", { data: "test" });
      queryCache.invalidate("test-key");

      const entry = queryCache.get("test-key");
      expect(entry).toBeNull();
    });

    it("should clear all cache entries", () => {
      queryCache.set("key1", { data: 1 });
      queryCache.set("key2", { data: 2 });
      queryCache.clear();

      expect(queryCache.get("key1")).toBeNull();
      expect(queryCache.get("key2")).toBeNull();
    });
  });

  describe("TTL handling", () => {
    it("should mark entries as fresh when within TTL", () => {
      queryCache.set("test-key", { data: "test" }, { ttl: 5000 });

      expect(queryCache.isFresh("test-key")).toBe(true);
    });

    it("should mark entries as stale after TTL expires", () => {
      queryCache.set("test-key", { data: "test" }, { ttl: 5000 });

      jest.advanceTimersByTime(6000);

      expect(queryCache.isFresh("test-key")).toBe(false);
      expect(queryCache.isStale("test-key")).toBe(true);
    });

    it("should remove entries after stale TTL expires", () => {
      queryCache.set("test-key", { data: "test" }, { ttl: 1000 });

      // Advance past TTL + stale time (30 minutes)
      jest.advanceTimersByTime(31 * 60 * 1000);

      const entry = queryCache.get("test-key");
      expect(entry).toBeNull();
    });
  });

  describe("fetch with deduplication", () => {
    it("should return cached data for fresh entries", async () => {
      const fetcher = jest.fn().mockResolvedValue({ data: "fetched" });

      queryCache.set("test-key", { data: "cached" });

      const result = await queryCache.fetch("test-key", fetcher);

      expect(result).toEqual({ data: "cached" });
      expect(fetcher).not.toHaveBeenCalled();
    });

    it("should fetch fresh data when cache is empty", async () => {
      const fetcher = jest.fn().mockResolvedValue({ data: "fetched" });

      const result = await queryCache.fetch("test-key", fetcher);

      expect(result).toEqual({ data: "fetched" });
      expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it("should deduplicate concurrent requests", async () => {
      const fetcher = jest.fn().mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ data: "fetched" }), 100))
      );

      // Start two concurrent fetches
      const promise1 = queryCache.fetch("test-key", fetcher);
      const promise2 = queryCache.fetch("test-key", fetcher);

      jest.advanceTimersByTime(100);

      const [result1, result2] = await Promise.all([promise1, promise2]);

      expect(result1).toEqual({ data: "fetched" });
      expect(result2).toEqual({ data: "fetched" });
      expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it("should return stale data and revalidate in background when staleWhileRevalidate is true", async () => {
      const fetcher = jest.fn().mockResolvedValue({ data: "new" });

      queryCache.set("test-key", { data: "stale" }, { ttl: 1000 });
      jest.advanceTimersByTime(2000); // Make it stale

      const result = await queryCache.fetch("test-key", fetcher, {
        staleWhileRevalidate: true,
      });

      expect(result).toEqual({ data: "stale" });
    });
  });

  describe("pattern invalidation", () => {
    it("should invalidate entries matching a string pattern", () => {
      queryCache.set("household:123:tasks", { data: 1 });
      queryCache.set("household:123:events", { data: 2 });
      queryCache.set("household:456:tasks", { data: 3 });

      queryCache.invalidatePattern("household:123");

      expect(queryCache.get("household:123:tasks")).toBeNull();
      expect(queryCache.get("household:123:events")).toBeNull();
      expect(queryCache.get("household:456:tasks")).not.toBeNull();
    });

    it("should invalidate entries matching a regex pattern", () => {
      queryCache.set("household:123:tasks", { data: 1 });
      queryCache.set("household:456:tasks", { data: 2 });
      queryCache.set("user:789:profile", { data: 3 });

      queryCache.invalidatePattern(/household:\d+:tasks/);

      expect(queryCache.get("household:123:tasks")).toBeNull();
      expect(queryCache.get("household:456:tasks")).toBeNull();
      expect(queryCache.get("user:789:profile")).not.toBeNull();
    });

    it("should invalidate all entries for a household", () => {
      queryCache.set("household:123:tasks", { data: 1 });
      queryCache.set("household:123:events", { data: 2 });
      queryCache.set("household:123:members", { data: 3 });

      queryCache.invalidateHousehold("123");

      expect(queryCache.get("household:123:tasks")).toBeNull();
      expect(queryCache.get("household:123:events")).toBeNull();
      expect(queryCache.get("household:123:members")).toBeNull();
    });
  });

  describe("cache stats", () => {
    it("should return correct cache statistics", () => {
      queryCache.set("fresh1", { data: 1 }, { ttl: 60000 });
      queryCache.set("fresh2", { data: 2 }, { ttl: 60000 });
      queryCache.set("stale1", { data: 3 }, { ttl: 1000 });

      jest.advanceTimersByTime(2000);

      const stats = queryCache.getStats();

      expect(stats.size).toBe(3);
      expect(stats.freshCount).toBe(2);
      expect(stats.staleCount).toBe(1);
      expect(stats.keys).toContain("fresh1");
      expect(stats.keys).toContain("stale1");
    });
  });
});

describe("cacheKeys", () => {
  it("should generate correct household key", () => {
    expect(cacheKeys.household("123")).toBe("household:123");
  });

  it("should generate correct tasks key", () => {
    expect(cacheKeys.tasks("123")).toBe("household:123:tasks");
  });

  it("should generate correct task key with task ID", () => {
    expect(cacheKeys.task("123", "task-456")).toBe("household:123:task:task-456");
  });

  it("should generate correct events by range key", () => {
    expect(cacheKeys.eventsByRange("123", "2024-01-01", "2024-01-31")).toBe(
      "household:123:events:2024-01-01:2024-01-31"
    );
  });

  it("should generate correct notifications key", () => {
    expect(cacheKeys.notifications("user-123")).toBe("user:user-123:notifications");
  });
});

describe("cacheTTL", () => {
  it("should have correct TTL values", () => {
    expect(cacheTTL.short).toBe(60000); // 1 minute
    expect(cacheTTL.medium).toBe(300000); // 5 minutes
    expect(cacheTTL.long).toBe(900000); // 15 minutes
    expect(cacheTTL.extended).toBe(3600000); // 1 hour
  });
});

describe("persistentCache", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it("should set and get items from localStorage", () => {
    persistentCache.set("test-key", { data: "test" });

    const result = persistentCache.get("test-key");
    expect(result).toEqual({ data: "test" });
  });

  it("should return null for non-existent keys", () => {
    const result = persistentCache.get("non-existent");
    expect(result).toBeNull();
  });

  it("should return null for expired entries", () => {
    jest.useFakeTimers();

    persistentCache.set("test-key", { data: "test" }, 1000);

    jest.advanceTimersByTime(2000);

    const result = persistentCache.get("test-key");
    expect(result).toBeNull();

    jest.useRealTimers();
  });

  it("should remove items from localStorage", () => {
    persistentCache.set("test-key", { data: "test" });
    persistentCache.remove("test-key");

    const result = persistentCache.get("test-key");
    expect(result).toBeNull();
  });
});
