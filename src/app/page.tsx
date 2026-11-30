import { Suspense } from "react";
import { ErrorBanner, LocaleToggle, UsernameForm } from "@/components/landing";
import Link from "next/link";
import { isOAuthConfigured } from "@/lib/auth/session";
import { parseLocale, translate } from "@/lib/i18n";
import { REPO_URL } from "@/lib/site";

const EXAMPLES = [
  "🦉 Night Owl Rustacean",
  "🐦 Early Bird Pythonista",
  "⚔️ Weekend Warrior Gopher",
  "🛡️ Code Guardian Type Wizard",
  "🔥 Unstoppable JavaScripter",
  "⚡ Burst Mode Rubyist",
  "💼 Nine-to-Five Javanaut",
  "🌱 Steady Polyglot",
];

async function LocalizedHome({
  searchParams,
  oauth,
}: Pick<PageProps<"/">, "searchParams"> & { oauth: boolean }) {
  const { lang } = await searchParams;
  const locale = parseLocale(lang);
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);
  return (
    <main className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-[radial-gradient(ellipse_at_top,#4c1d95_0%,#0f172a_45%,#000_80%)]">
      <header className="flex items-center justify-between px-6 py-5">
        <span className="font-bold tracking-tight">git-wrapped</span>
        <div className="flex items-center gap-2">
          <Link
            href={`/compare?lang=${locale}`}
            className="rounded-full bg-white/10 px-4 py-1.5 text-sm ring-1 ring-white/15 transition hover:bg-white/20"
          >
            {t("compareNav")}
          </Link>
          <Suspense>
            <LocaleToggle locale={locale} />
          </Suspense>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-white/10 px-4 py-1.5 text-sm ring-1 ring-white/15 transition hover:bg-white/20"
          >
            {t("star")}
          </a>
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
        <p className="rounded-full bg-white/10 px-4 py-1 text-sm text-white/80 ring-1 ring-white/15">
          {t("yearBadge")}
        </p>
        <h1 className="text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl">
          {t("heroLead")}{" "}
          <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-amber-200 bg-clip-text text-transparent">
            {t("heroAccent")}
          </span>
        </h1>
        <p className="max-w-xl text-lg text-white/70">{t("heroSub")}</p>

        <Suspense>
          <ErrorBanner locale={locale} />
        </Suspense>
        <UsernameForm locale={locale} />

        {oauth && (
          <p className="text-sm text-white/60">
            {t("privatePrompt")}{" "}
            <a href="/api/auth/login" className="font-semibold text-white underline underline-offset-4">
              {t("signIn")}
            </a>
          </p>
        )}

        <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
          {EXAMPLES.map((example) => (
            <span
              key={example}
              className="rounded-full bg-white/5 px-3 py-1.5 text-sm text-white/70 ring-1 ring-white/10"
            >
              {example}
            </span>
          ))}
        </div>
      </section>

      <footer className="px-6 py-6 text-center text-sm text-white/40">
        {t("footerOpen")}{" "}
        <a href={REPO_URL} className="underline underline-offset-4 hover:text-white/70">
          {t("addOwn")}
        </a>{" "}
        · {t("notAffiliated")}
      </footer>
    </main>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense>
      <LocalizedHome searchParams={searchParams} oauth={isOAuthConfigured()} />
    </Suspense>
  );
}
