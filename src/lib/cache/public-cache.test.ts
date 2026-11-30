import { describe, expect, it, vi } from "vitest";
import type { WrappedData, WrappedResult } from "@/lib/github/types";
import { createPublicWrappedCache } from "./public-cache";

function makeOk(login: string, contributions = 42): WrappedResult {
  const data: WrappedData = {
    year: 2026,
    from: "2026-01-01T00:00:00Z",
    to: "2026-11-30T00:00:00Z",
    user: {
      login,
      name: login,
      avatarUrl: "https://example.com/a.png",
      createdAt: "2020-01-01T00:00:00Z",
      followers: 10,
    },
    totals: {
      contributions,
      commits: contributions,
      pullRequests: 1,
      issues: 1,
      reviews: 1,
      reposCreated: 1,
      privateContributions: 0,
    },
    calendar: [],
    repos: [],
    languages: [],
    commitTimes: [],
  };
  return { status: "ok", data };
}

describe("createPublicWrappedCache", () => {
  it("coalesces concurrent requests for the same username regardless of case", async () => {
    const cache = createPublicWrappedCache();
    let resolveFetch!: (value: WrappedResult) => void;
    const fetcher = vi.fn(
      () =>
        new Promise<WrappedResult>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const p1 = cache.get("Torvalds", fetcher);
    const p2 = cache.get("torvalds", fetcher);
    const p3 = cache.get("TORVALDS", fetcher);

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith("torvalds");

    resolveFetch(makeOk("torvalds"));
    const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
    expect(r1.status).toBe("ok");
    expect(r2).toEqual(r1);
    expect(r3).toEqual(r1);
  });

  it("serves fresh cached entries without calling fetcher again", async () => {
    let time = 1_000;
    const cache = createPublicWrappedCache({ freshTtlMs: 60_000, now: () => time });
    const fetcher = vi.fn(async (login: string) => makeOk(login));

    await cache.get("octocat", fetcher);
    time += 30_000;
    await cache.get("octocat", fetcher);

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("falls back to stale ok result when GitHub rate-limits on revalidation", async () => {
    let time = 1_000;
    const cache = createPublicWrappedCache({
      freshTtlMs: 10_000,
      staleTtlMs: 100_000,
      now: () => time,
    });

    const fetcher = vi
      .fn<(login: string) => Promise<WrappedResult>>()
      .mockResolvedValueOnce(makeOk("octocat", 99))
      .mockResolvedValueOnce({ status: "error", kind: "rate_limited" });

    const first = await cache.get("octocat", fetcher);
    expect(first.status).toBe("ok");

    time += 20_000;
    const second = await cache.get("octocat", fetcher);
    expect(second.status).toBe("ok");
    if (second.status === "ok") {
      expect(second.data.totals.contributions).toBe(99);
    }
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("does not cache error responses when no stale entry exists", async () => {
    const cache = createPublicWrappedCache();
    const fetcher = vi
      .fn<(login: string) => Promise<WrappedResult>>()
      .mockResolvedValueOnce({ status: "error", kind: "rate_limited" })
      .mockResolvedValueOnce(makeOk("octocat", 55));

    const first = await cache.get("octocat", fetcher);
    expect(first).toEqual({ status: "error", kind: "rate_limited" });

    const second = await cache.get("octocat", fetcher);
    expect(second.status).toBe("ok");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("evicts oldest entry when maxEntries is exceeded", async () => {
    let time = 1_000;
    const cache = createPublicWrappedCache({ maxEntries: 2, now: () => time });
    const fetcher = vi.fn(async (login: string) => makeOk(login));

    await cache.get("user1", fetcher);
    time += 10;
    await cache.get("user2", fetcher);
    time += 10;
    await cache.get("user3", fetcher);

    // user1 was evicted, so fetching it again calls fetcher
    await cache.get("user1", fetcher);
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
});
