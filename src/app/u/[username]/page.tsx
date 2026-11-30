import type { Metadata } from "next";
import { Suspense } from "react";
import { GitHubErrorScreen } from "@/components/github-error";
import { LoadingScreen, StatusScreen } from "@/components/screens";
import { Wrapped } from "@/components/wrapped/Wrapped";
import { getPublicWrapped } from "@/lib/data";
import { isValidLogin } from "@/lib/github/fetch-wrapped";
import { parseLocale, translate } from "@/lib/i18n";
import { parseTzOffset } from "@/lib/timezone";

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  const { tz } = await searchParams;
  const offset = parseTzOffset(typeof tz === "string" ? tz : null);
  const image = `/api/og/${encodeURIComponent(username)}${offset !== null ? `?tz=${offset}` : ""}`;
  const title = `@${username}'s year in code — git-wrapped`;
  const description = `See ${username}'s GitHub year in review and developer personality. Then get yours.`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

async function UserWrapped({ params, searchParams }: PageProps<"/u/[username]">) {
  const { username } = await params;
  const { lang } = await searchParams;
  const locale = parseLocale(lang);
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string>) =>
    translate(locale, key, vars);
  if (!isValidLogin(username)) {
    return (
      <StatusScreen emoji="🤔" title={t("invalidUserTitle")}>
        {t("invalidUserBody")}
      </StatusScreen>
    );
  }

  const result = await getPublicWrapped(username);
  if (result.status === "error") return <GitHubErrorScreen kind={result.kind} />;
  if (result.status === "not_found") {
    return (
      <StatusScreen emoji="🕵️" title={t("notFoundTitle", { login: username })}>
        {t("notFoundBody")}
      </StatusScreen>
    );
  }
  return <Wrapped data={result.data} locale={locale} />;
}

export default function UserPage(props: PageProps<"/u/[username]">) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <UserWrapped params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
