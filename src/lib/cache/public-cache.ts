import type { WrappedResult } from "@/lib/github/types";

interface CacheEntry {
  result: WrappedResult;
  cachedAt: number;
}

export interface PublicWrappedCacheOptions {
  freshTtlMs?: number;
  staleTtlMs?: number;
  maxEntries?: number;
  now?: () => number;
}

const DEFAULT_FRESH_TTL_MS = 60 * 60 * 1000; // 1 hour
const DEFAULT_STALE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const DEFAULT_MAX_ENTRIES = 500;

/**
 * In-memory request coalescing + stale-while-error cache for public wrapped data.
 * Prevents concurrent cold-cache stampedes (e.g. metadata + page + OG image) and
 * serves stale data if GitHub rate-limits or hiccups during viral traffic.
 */
export function createPublicWrappedCache(options: PublicWrappedCacheOptions = {}) {
  const freshTtlMs = options.freshTtlMs ?? DEFAULT_FRESH_TTL_MS;
  const staleTtlMs = options.staleTtlMs ?? DEFAULT_STALE_TTL_MS;
  const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
  const now = options.now ?? (() => Date.now());

  const cache = new Map<string, CacheEntry>();
  const inFlight = new Map<string, Promise<WrappedResult>>();

  function setEntry(key: string, result: WrappedResult) {
    if (cache.has(key)) cache.delete(key);
    else if (cache.size >= maxEntries) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey !== undefined) cache.delete(oldestKey);
    }
    cache.set(key, { result, cachedAt: now() });
  }

  async function get(
    login: string,
    fetcher: (normalizedLogin: string) => Promise<WrappedResult>,
  ): Promise<WrappedResult> {
    const key = login.toLowerCase();
    const existing = cache.get(key);
    const currentTime = now();

    if (existing && currentTime - existing.cachedAt < freshTtlMs) {
      // Refresh LRU position
      cache.delete(key);
      cache.set(key, existing);
      return existing.result;
    }

    const pending = inFlight.get(key);
    if (pending) return pending;

    const promise = (async () => {
      try {
        const fresh = await fetcher(key);
        if (fresh.status === "ok" || fresh.status === "not_found") {
          setEntry(key, fresh);
          return fresh;
        }
        if (
          existing &&
          existing.result.status === "ok" &&
          currentTime - existing.cachedAt < staleTtlMs
        ) {
          return existing.result;
        }
        return fresh;
      } catch (error) {
        if (
          existing &&
          existing.result.status === "ok" &&
          currentTime - existing.cachedAt < staleTtlMs
        ) {
          return existing.result;
        }
        throw error;
      } finally {
        inFlight.delete(key);
      }
    })();

    inFlight.set(key, promise);
    return promise;
  }

  return { get };
}
