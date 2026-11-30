import { isValidLogin } from "./github/fetch-wrapped";
import type { MessageKey } from "./i18n";

export interface CompareUser {
  login: string;
  name: string;
  avatarUrl: string;
  year: number;
  totalContributions: number;
  longestStreakDays: number;
  pullRequests: number;
  activeDays: number;
  topLanguage: string;
  personalityTitle: string;
  personalityEmoji: string;
  personalityColors: [string, string];
}

export interface CompareMetric {
  key: string;
  label: MessageKey;
  values: [number, number];
  leader: 0 | 1 | null;
}

export interface LeaderboardEntry {
  login: string;
  name: string;
  avatarUrl: string;
  totalContributions: number;
  updatedAt: number;
}

export function parseUsers(value: string | null): [string, string] | null {
  if (!value) return null;
  const parts = value.split(",").map((part) => part.trim().replace(/^@/, "").toLowerCase());
  if (parts.length !== 2 || parts.some((part) => !isValidLogin(part))) return null;
  if (parts[0] === parts[1]) return null;
  return [parts[0], parts[1]];
}

export function buildMetrics(a: CompareUser, b: CompareUser): CompareMetric[] {
  const metric = (
    key: string,
    label: MessageKey,
    left: number,
    right: number,
  ): CompareMetric => ({
    key,
    label,
    values: [left, right],
    leader: left === right ? null : left > right ? 0 : 1,
  });
  return [
    metric("contributions", "ogContributions", a.totalContributions, b.totalContributions),
    metric("streak", "ogStreak", a.longestStreakDays, b.longestStreakDays),
    metric("pullRequests", "ogPullRequests", a.pullRequests, b.pullRequests),
    metric("activeDays", "ogActiveDays", a.activeDays, b.activeDays),
  ];
}

export function mergeLeaderboard(
  current: unknown,
  additions: CompareUser[],
  max = 10,
): LeaderboardEntry[] {
  const now = Date.now();
  const map = new Map<string, LeaderboardEntry>();
  if (Array.isArray(current)) {
    for (const item of current) {
      if (
        item &&
        typeof item === "object" &&
        typeof item.login === "string" &&
        isValidLogin(item.login) &&
        Number.isFinite(item.totalContributions) &&
        Number.isFinite(item.updatedAt)
      ) {
        const entry = item as LeaderboardEntry;
        map.set(entry.login.toLowerCase(), entry);
      }
    }
  }
  for (const user of additions) {
    const key = user.login.toLowerCase();
    const existing = map.get(key);
    if (!existing || user.totalContributions > existing.totalContributions) {
      map.set(key, {
        login: key,
        name: user.name,
        avatarUrl: user.avatarUrl,
        totalContributions: user.totalContributions,
        updatedAt: now,
      });
    }
  }
  return [...map.values()]
    .sort((x, y) => y.totalContributions - x.totalContributions || x.login.localeCompare(y.login))
    .slice(0, max);
}
