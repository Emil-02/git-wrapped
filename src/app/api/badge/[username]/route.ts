import type { NextRequest } from "next/server";
import { renderBadge } from "@/lib/badge";
import { getPublicWrapped } from "@/lib/data";
import { isValidLogin } from "@/lib/github/fetch-wrapped";
import { getPersonality } from "@/lib/personality";
import { computeStats } from "@/lib/stats";

const FALLBACK_COLORS: [string, string] = ["#4b5563", "#6b7280"];
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
};

function svgResponse(body: string, status = 200, headers: Record<string, string> = CACHE_HEADERS) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", ...headers },
  });
}

function unavailable() {
  return svgResponse(
    renderBadge({ label: "git-wrapped", value: "unavailable", color: FALLBACK_COLORS }),
  );
}

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/badge/[username]">) {
  const { username } = await ctx.params;

  if (!isValidLogin(username)) {
    return svgResponse(
      renderBadge({ label: "git-wrapped", value: "not found", color: FALLBACK_COLORS }),
      200,
    );
  }

  const result = await getPublicWrapped(username.toLowerCase());
  if (result.status === "not_found") {
    return svgResponse(
      renderBadge({ label: "git-wrapped", value: "not found", color: FALLBACK_COLORS }),
    );
  }
  if (result.status === "error") return unavailable();

  const stats = computeStats(result.data, 0);
  const personality = getPersonality(stats);
  const contributions = stats.totalContributions.toLocaleString("en-US");

  return svgResponse(
    renderBadge({
      label: `${stats.year} Wrapped`,
      value: `${personality.emoji} ${personality.title} · ${contributions}`,
      color: personality.colors,
    }),
  );
}
