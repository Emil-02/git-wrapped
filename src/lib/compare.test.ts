import { describe, expect, it } from "vitest";
import { buildMetrics, mergeLeaderboard, parseUsers, type CompareUser } from "./compare";

const user = (login: string, overrides: Partial<CompareUser> = {}): CompareUser => ({
  login,
  name: login,
  avatarUrl: "https://example.com/a.png",
  year: 2026,
  totalContributions: 100,
  longestStreakDays: 10,
  pullRequests: 5,
  activeDays: 50,
  topLanguage: "TypeScript",
  personalityTitle: "Night Owl",
  personalityEmoji: "🦉",
  personalityColors: ["#000000", "#ffffff"],
  ...overrides,
});

describe("parseUsers", () => {
  it("accepts two different valid logins", () => {
    expect(parseUsers(" alice , @bob ")).toEqual(["alice", "bob"]);
  });

  it("rejects invalid, duplicate or missing logins", () => {
    expect(parseUsers("alice")).toBeNull();
    expect(parseUsers("alice,alice")).toBeNull();
    expect(parseUsers("alice,not a login")).toBeNull();
    expect(parseUsers(null)).toBeNull();
  });
});

describe("buildMetrics", () => {
  it("picks the higher value and marks ties", () => {
    const metrics = buildMetrics(user("a"), user("b", { totalContributions: 200 }));
    expect(metrics[0].leader).toBe(1);
    expect(metrics[1].leader).toBeNull();
    expect(metrics[0].values).toEqual([100, 200]);
  });
});

describe("mergeLeaderboard", () => {
  it("deduplicates, ranks by contributions and caps the list", () => {
    const merged = mergeLeaderboard(
      [{ login: "old", name: "Old", avatarUrl: "", totalContributions: 300, updatedAt: 1 }],
      [user("new", { totalContributions: 500 }), user("old", { totalContributions: 250 })],
      2,
    );
    expect(merged.map((entry) => entry.login)).toEqual(["new", "old"]);
    expect(merged[1].totalContributions).toBe(300);
  });

  it("ignores malformed stored entries", () => {
    expect(mergeLeaderboard([null, { login: 12 }, "x"], [user("ok")])).toHaveLength(1);
  });
});
