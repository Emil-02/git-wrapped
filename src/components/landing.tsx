"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { translate, type Locale, type MessageKey } from "@/lib/i18n";

const LOGIN_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function LocaleToggle({ locale }: { locale: Locale }) {
  const params = useSearchParams();
  const next = locale === "en" ? "id" : "en";
  const query = new URLSearchParams(params.toString());
  query.set("lang", next);
  return (
    <Link
      href={`?${query.toString()}`}
      className="rounded-full bg-white/10 px-4 py-1.5 text-sm ring-1 ring-white/15 transition hover:bg-white/20"
    >
      {translate(locale, "switchLocale")}
    </Link>
  );
}

export function UsernameForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const t = (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const login = value.trim().replace(/^@/, "").replace(/^https?:\/\/github\.com\//i, "").split("/")[0];
    if (!LOGIN_PATTERN.test(login)) {
      setError(t("invalidUsername"));
      return;
    }
    setError(null);
    setPending(true);
    router.push(`/u/${login}?lang=${locale}`);
  };

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-md flex-col gap-2">
      <div className="flex rounded-full bg-white/10 p-1.5 ring-1 ring-white/20 focus-within:ring-2 focus-within:ring-violet-400">
        <span className="hidden items-center pl-4 text-white/50 sm:flex">github.com/</span>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t("usernamePlaceholder")}
          aria-label={t("usernameAria")}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-white outline-none placeholder:text-white/30 sm:px-1"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60 sm:px-5 sm:text-base"
        >
          {pending ? t("wrapping") : t("wrapIt")}
        </button>
      </div>
      {error && <p className="pl-4 text-sm text-rose-300">{error}</p>}
    </form>
  );
}

const ERROR_KEYS: Record<string, MessageKey> = {
  oauth_not_configured: "oauthNotConfigured",
  oauth_state: "oauthState",
  oauth_exchange: "oauthExchange",
};

export function ErrorBanner({ locale }: { locale: Locale }) {
  const error = useSearchParams().get("error");
  if (!error) return null;
  return (
    <p className="rounded-xl bg-rose-500/15 px-4 py-2 text-sm text-rose-200 ring-1 ring-rose-400/30">
      {translate(locale, ERROR_KEYS[error] ?? "somethingWrong")}
    </p>
  );
}
