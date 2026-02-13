"use client";

// ============================================
// In-Memory Cache with TTL
// ============================================

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

interface CacheOptions {
  ttl?: number; // Time to live in milliseconds
  staleWhileRevalidate?: boolean;
}

const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes
const STALE_TTL = 30 * 60 * 1000; // 30 minutes for stale data

class QueryCache {
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private pendingRequests: Map<string, Promise<unknown>> = new Map();
  private subscribers: Map<string, Set<(data: unknown) => void>> = new Map();

  /**
   * Get data from cache
   */
  get<T>(key: string): CacheEntry<T> | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    // Check if completely expired (past stale time)
    if (Date.now() > entry.expiresAt + STALE_TTL) {
      this.cache.delete(key);
      return null;
    }

    return entry as CacheEntry<T>;
  }

  /**
   * Set data in cache
   */
  set<T>(key: string, data: T, options: CacheOptions = {}): void {
    const ttl = options.ttl ?? DEFAULT_TTL;
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      expiresAt: Date.now() + ttl,
    };

    this.cache.set(key, entry);
    this.notifySubscribers(key, data);
  }

  /**
   * Check if cache entry is fresh
   */
  isFresh(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    return Date.now() < entry.expiresAt;
  }

  /**
   * Check if cache entry is stale but still usable
   */
  isStale(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    return Date.now() >= entry.expiresAt && Date.now() < entry.expiresAt + STALE_TTL;
  }

  /**
   * Invalidate cache entry
   */
  invalidate(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Invalidate all entries matching a pattern
   */
  invalidatePattern(pattern: string | RegExp): void {
    const regex = typeof pattern === "string" ? new RegExp(pattern) : pattern;
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Invalidate all entries for a household
   */
  invalidateHousehold(householdId: string): void {
    this.invalidatePattern(new RegExp(`household:${householdId}`));
  }

  /**
   * Clear entire cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Deduplicated fetch with stale-while-revalidate
   */
  async fetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> {
    // Return fresh data immediately
    const cached = this.get<T>(key);
    if (cached && this.isFresh(key)) {
      return cached.data;
    }

    // Check for pending request to deduplicate
    const pending = this.pendingRequests.get(key);
    if (pending) {
      return pending as Promise<T>;
    }

    // If we have stale data and staleWhileRevalidate is enabled,
    // return stale data and revalidate in background
    if (cached && this.isStale(key) && options.staleWhileRevalidate) {
      this.revalidateInBackground(key, fetcher, options);
      return cached.data;
    }

    // Fetch fresh data
    const fetchPromise = fetcher()
      .then((data) => {
        this.set(key, data, options);
        this.pendingRequests.delete(key);
        return data;
      })
      .catch((error) => {
        this.pendingRequests.delete(key);
        // Return stale data on error if available
        if (cached) {
          return cached.data;
        }
        throw error;
      });

    this.pendingRequests.set(key, fetchPromise);
    return fetchPromise;
  }

  /**
   * Revalidate data in background
   */
  private revalidateInBackground<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: CacheOptions
  ): void {
    // Don't start another revalidation if one is in progress
    if (this.pendingRequests.has(key)) return;

    const fetchPromise = fetcher()
      .then((data) => {
        this.set(key, data, options);
        this.pendingRequests.delete(key);
      })
      .catch(() => {
        this.pendingRequests.delete(key);
      });

    this.pendingRequests.set(key, fetchPromise);
  }

  /**
   * Subscribe to cache updates for a key
   */
  subscribe<T>(key: string, callback: (data: T) => void): () => void {
    if (!this.subscribers.has(key)) {
      this.subscribers.set(key, new Set());
    }
    this.subscribers.get(key)!.add(callback as (data: unknown) => void);

    return () => {
      const subs = this.subscribers.get(key);
      if (subs) {
        subs.delete(callback as (data: unknown) => void);
        if (subs.size === 0) {
          this.subscribers.delete(key);
        }
      }
    };
  }

  private notifySubscribers<T>(key: string, data: T): void {
    const subs = this.subscribers.get(key);
    if (subs) {
      subs.forEach((callback) => callback(data));
    }
  }

  /**
   * Get cache stats for debugging
   */
  getStats(): {
    size: number;
    keys: string[];
    freshCount: number;
    staleCount: number;
  } {
    let freshCount = 0;
    let staleCount = 0;

    for (const key of this.cache.keys()) {
      if (this.isFresh(key)) {
        freshCount++;
      } else if (this.isStale(key)) {
        staleCount++;
      }
    }

    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      freshCount,
      staleCount,
    };
  }
}

// Singleton instance
export const queryCache = new QueryCache();

// ============================================
// Cache Key Builders
// ============================================

export const cacheKeys = {
  // Household keys
  household: (id: string) => `household:${id}`,
  householdMembers: (id: string) => `household:${id}:members`,
  userHouseholds: (userId: string) => `user:${userId}:households`,

  // Task keys
  tasks: (householdId: string) => `household:${householdId}:tasks`,
  task: (householdId: string, taskId: string) =>
    `household:${householdId}:task:${taskId}`,
  tasksByStatus: (householdId: string, status: string) =>
    `household:${householdId}:tasks:status:${status}`,
  tasksByAssignee: (householdId: string, userId: string) =>
    `household:${householdId}:tasks:assignee:${userId}`,

  // Event keys
  events: (householdId: string) => `household:${householdId}:events`,
  eventsByRange: (householdId: string, start: string, end: string) =>
    `household:${householdId}:events:${start}:${end}`,

  // Document keys
  documents: (householdId: string) => `household:${householdId}:documents`,
  documentsByCategory: (householdId: string, category: string) =>
    `household:${householdId}:documents:category:${category}`,

  // Maintenance keys
  maintenance: (householdId: string) => `household:${householdId}:maintenance`,
  maintenanceDue: (householdId: string) =>
    `household:${householdId}:maintenance:due`,

  // Notification keys
  notifications: (userId: string) => `user:${userId}:notifications`,
  unreadCount: (userId: string) => `user:${userId}:notifications:unread`,

  // Activity keys
  activity: (householdId: string) => `household:${householdId}:activity`,

  // Audit log keys
  auditLogs: (householdId: string) => `household:${householdId}:audit`,
};

// ============================================
// Cache TTL Presets
// ============================================

export const cacheTTL = {
  short: 1 * 60 * 1000, // 1 minute
  medium: 5 * 60 * 1000, // 5 minutes
  long: 15 * 60 * 1000, // 15 minutes
  extended: 60 * 60 * 1000, // 1 hour
};

// ============================================
// Prefetch Utilities
// ============================================

export function prefetchOnHover<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: CacheOptions = {}
): () => void {
  let timeout: NodeJS.Timeout | null = null;

  return () => {
    // Debounce prefetch
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
      if (!queryCache.isFresh(key)) {
        queryCache.fetch(key, fetcher, options);
      }
    }, 100);
  };
}

// ============================================
// Local Storage Cache for Persistence
// ============================================

const STORAGE_PREFIX = "homestead_cache_";
const STORAGE_VERSION = "v1";

export const persistentCache = {
  get<T>(key: string): T | null {
    if (typeof window === "undefined") return null;

    try {
      const item = localStorage.getItem(`${STORAGE_PREFIX}${STORAGE_VERSION}_${key}`);
      if (!item) return null;

      const { data, expiresAt } = JSON.parse(item);
      if (Date.now() > expiresAt) {
        localStorage.removeItem(`${STORAGE_PREFIX}${STORAGE_VERSION}_${key}`);
        return null;
      }

      return data as T;
    } catch {
      return null;
    }
  },

  set<T>(key: string, data: T, ttl: number = cacheTTL.long): void {
    if (typeof window === "undefined") return;

    try {
      const item = {
        data,
        expiresAt: Date.now() + ttl,
      };
      localStorage.setItem(
        `${STORAGE_PREFIX}${STORAGE_VERSION}_${key}`,
        JSON.stringify(item)
      );
    } catch {
      // Storage full or disabled, ignore
    }
  },

  remove(key: string): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(`${STORAGE_PREFIX}${STORAGE_VERSION}_${key}`);
  },

  clear(): void {
    if (typeof window === "undefined") return;

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
  },
};
