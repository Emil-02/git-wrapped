"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { LocaleToggle } from "@/components/landing";
import {
  mergeLeaderboard,
  type CompareMetric,
  type CompareUser,
  type LeaderboardEntry,
} from "@/lib/compare";
import { translate, type Locale } from "@/lib/i18n";

const STORAGE_KEY = "git-wrapped-leaderboard";
const noopSubscribe = () => () => {};

function parseBoard(raw: string): LeaderboardEntry[] {
  try {
    return raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

export function CompareView({ locale, initialUsers }: { locale: Locale; initialUsers?: string }) {
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);
  const pair = initialUsers?.split(",") ?? [];
  const [a, setA] = useState(pair[0] ?? "");
  const [b, setB] = useState(pair[1] ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<CompareUser[] | null>(null);
  const [metrics, setMetrics] = useState<CompareMetric[] | null>(null);
  const [version, setVersion] = useState(0);
  const stored = useSyncExternalStore(
    noopSubscribe,
    () => `${version}:${localStorage.getItem(STORAGE_KEY) ?? ""}`,
    () => "",
  );
  const board = useMemo(() => parseBoard(stored.slice(stored.indexOf(":") + 1)), [stored]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const query = new URLSearchParams({ users: `${a.trim()},${b.trim()}`, lang: locale });
      const response = await fetch(`/api/compare?${query.toString()}`);
      if (!response.ok) throw new Error(await response.text());
      const data = (await response.json()) as { users: CompareUser[]; metrics: CompareMetric[] };
      setUsers(data.users);
      setMetrics(data.metrics);
      const previous = parseBoard(stored.slice(stored.indexOf(":") + 1));
      const next = mergeLeaderboard(previous, data.users);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setVersion((v) => v + 1);
    } catch {
      setError(t("compareError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative flex min-h-[100dvh] flex-col bg-[radial-gradient(ellipse_at_top,#4c1d95_0%,#0f172a_45%,#000_80%)]">
      <header className="flex items-center justify-between px-6 py-5">
        <Link href={`/?lang=${locale}`} className="font-bold tracking-tight">
          git-wrapped
        </Link>
        <div className="flex items-center gap-2">
          <LocaleToggle locale={locale} />
          <Link href={`/?lang=${locale}`} className="rounded-full bg-white/10 px-4 py-1.5 text-sm ring-1 ring-white/15 hover:bg-white/20">
            ←
          </Link>
        </div>
      </header>

      <section className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        <h1 className="text-3xl font-black sm:text-5xl">{t("compareTitle")}</h1>
        <p className="mt-2 text-white/70">{t("compareSub")}</p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            value={a}
            onChange={(e) => setA(e.target.value)}
            placeholder={t("comparePlaceholderA")}
            aria-label={t("usernameAria")}
            className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2.5 text-white outline-none ring-1 ring-white/20 placeholder:text-white/30 focus:ring-violet-400"
          />
          <input
            value={b}
            onChange={(e) => setB(e.target.value)}
            placeholder={t("comparePlaceholderB")}
            aria-label={t("usernameAria")}
            className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2.5 text-white outline-none ring-1 ring-white/20 placeholder:text-white/30 focus:ring-violet-400"
          />
          <button
            type="submit"
            disabled={busy || !a.trim() || !b.trim()}
            className="shrink-0 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-6 py-2.5 font-semibold disabled:opacity-60"
          >
            {busy ? t("compareLoading") : t("compareAction")}
          </button>
        </form>
        {error && <p className="mt-3 text-sm text-rose-300" role="alert">{error}</p>}

        {users && metrics && (
          <div className="mt-8 rounded-3xl bg-white/5 p-5 ring-1 ring-white/10">
            <div className="grid grid-cols-2 gap-4">
              {users.map((user, i) => (
                <div key={user.login} className="flex flex-col items-center gap-2 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={user.avatarUrl} alt="" className="h-16 w-16 rounded-full ring-2 ring-white/70" />
                  <p className="truncate font-bold">{user.name}</p>
                  <p className="text-sm text-white/60">@{user.login}</p>
                  <p className="text-2xl">{user.personalityEmoji}</p>
                  <p className="text-sm font-semibold">{user.personalityTitle}</p>
                  <Link
                    href={`/u/${user.login}?lang=${locale}`}
                    className="text-xs text-violet-300 underline underline-offset-4"
                  >
                    {t("viewWrapped")}
                  </Link>
                  <div className="mt-2 h-1 w-full rounded-full" style={{ background: user.personalityColors[i] }} />
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-col gap-5">
              {metrics.map((metric) => {
                const max = Math.max(metric.values[0], metric.values[1], 1);
                return (
                  <div key={metric.key}>
                    <div className="mb-1 flex justify-between text-sm text-white/70">
                      <span className={metric.leader === 0 ? "font-bold text-emerald-300" : ""}>
                        {metric.values[0].toLocaleString()}
                      </span>
                      <span className="uppercase tracking-wider">{t(metric.label)}</span>
                      <span className={metric.leader === 1 ? "font-bold text-emerald-300" : ""}>
                        {metric.values[1].toLocaleString()}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      {metric.values.map((value, i) => (
                        <div key={i} className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full ${metric.leader === i ? "bg-emerald-400" : "bg-violet-400"}`}
                            style={{ width: `${(value / max) * 100}%` }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-8">
          <h2 className="text-xl font-bold">{t("leaderboardTitle")}</h2>
          {board.length === 0 ? (
            <p className="mt-2 text-sm text-white/60">{t("leaderboardEmpty")}</p>
          ) : (
            <ol className="mt-3 flex flex-col gap-2">
              {board.map((entry, i) => (
                <li key={entry.login} className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-2 ring-1 ring-white/10">
                  <span className="w-6 text-white/50">{i + 1}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={entry.avatarUrl} alt="" className="h-8 w-8 rounded-full" />
                  <span className="min-w-0 flex-1 truncate">@{entry.login}</span>
                  <span className="font-bold">{entry.totalContributions.toLocaleString()}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-2 text-xs text-white/40">{t("leaderboardNote")}</p>
        </div>
      </section>
    </main>
  );
}
