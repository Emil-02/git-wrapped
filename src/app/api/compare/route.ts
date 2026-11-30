import type { NextRequest } from "next/server";
import { buildMetrics, parseUsers, type CompareUser } from "@/lib/compare";
import { getPublicWrapped } from "@/lib/data";
import { getPersonality } from "@/lib/personality";
import { computeStats } from "@/lib/stats";

function toCompareUser(login: string, data: Parameters<typeof computeStats>[0]): CompareUser {
  const stats = computeStats(data, 0);
  const personality = getPersonality(stats);
  return {
    login: stats.login,
    name: stats.name,
    avatarUrl: stats.avatarUrl,
    year: stats.year,
    totalContributions: stats.totalContributions,
    longestStreakDays: stats.longestStreak.days,
    pullRequests: stats.pullRequests,
    activeDays: stats.activeDays,
    topLanguage: stats.topLanguages[0]?.name ?? "—",
    personalityTitle: personality.title,
    personalityEmoji: personality.emoji,
    personalityColors: personality.colors,
  };
}

export async function GET(request: NextRequest) {
  const users = parseUsers(request.nextUrl.searchParams.get("users"));
  if (!users) {
    return Response.json({ error: "Provide two different valid GitHub usernames." }, { status: 400 });
  }

  const [first, second] = await Promise.all(users.map((login) => getPublicWrapped(login)));
  if (first.status !== "ok" || second.status !== "ok") {
    const failed = first.status !== "ok" ? first : second;
    const status = failed.status === "not_found" ? 404 : 503;
    const login = failed.status === "not_found" ? failed.login : users[first.status !== "ok" ? 0 : 1];
    return Response.json({ error: `Could not load ${login}.` }, { status });
  }

  const pair = [
    toCompareUser(users[0], first.data),
    toCompareUser(users[1], second.data),
  ];
  return Response.json(
    { users: pair, metrics: buildMetrics(pair[0], pair[1]) },
    { headers: { "Cache-Control": "public, max-age=600, s-maxage=3600" } },
  );
}
