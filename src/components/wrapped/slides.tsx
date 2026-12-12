"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { translate, type Locale, type MessageKey } from "@/lib/i18n";
import type { Personality } from "@/lib/personality";
import { MONTHS, WEEKDAYS, formatHour, type WrappedStats } from "@/lib/stats";
import { AnimatedNumber } from "./AnimatedNumber";

export interface SlideDefinition {
  id: string;
  background: string;
  content: ReactNode;
}

const ID_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

type T = (key: MessageKey, vars?: Record<string, string | number>) => string;
const translator = (locale: Locale): T => (key, vars) => translate(locale, key, vars);

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
});

function Kicker({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.p {...rise(delay)} className="text-sm font-semibold uppercase tracking-[0.2em] text-white/70">
      {children}
    </motion.p>
  );
}

function Headline({ children, delay = 0.15 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.h2 {...rise(delay)} className="text-4xl font-black leading-tight text-white">
      {children}
    </motion.h2>
  );
}

function Caption({ children, delay = 0.6 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.p {...rise(delay)} className="text-lg text-white/80">
      {children}
    </motion.p>
  );
}

function formatDate(date: string, locale: Locale): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(locale === "id" ? "id-ID" : "en-US", {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function IntroSlide({ stats, t }: { stats: WrappedStats; t: T }) {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <motion.img
        src={stats.avatarUrl}
        alt=""
        width={128}
        height={128}
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className="h-32 w-32 rounded-full border-4 border-white/80 shadow-2xl"
      />
      <Kicker delay={0.3}>{t("introKicker", { year: stats.year })}</Kicker>
      <Headline delay={0.45}>{t("introHey", { name: stats.name.split(" ")[0] })}</Headline>
      <Caption delay={0.8}>{t("introCaption")}</Caption>
    </div>
  );
}

function ContributionsSlide({ stats, t }: { stats: WrappedStats; t: T }) {
  return (
    <div className="flex flex-col gap-4">
      <Kicker>{t("contributedKicker")}</Kicker>
      <motion.div {...rise(0.2)} className="text-7xl font-black text-white">
        <AnimatedNumber value={stats.totalContributions} />
      </motion.div>
      <Headline delay={0.3}>{t("contributions")}</Headline>
      <Caption delay={1}>
        {t("contributedCaption", {
          avg: stats.averagePerActiveDay,
          days: stats.activeDays,
        })}
      </Caption>
      {stats.privateContributions > 0 && (
        <Caption delay={1.3}>{t("secretCaption", { count: stats.privateContributions.toLocaleString("en-US") })}</Caption>
      )}
    </div>
  );
}

function QuietYearSlide({ stats, t }: { stats: WrappedStats; t: T }) {
  return (
    <div className="flex flex-col gap-4">
      <Kicker>{t("quietKicker", { year: stats.year })}</Kicker>
      <Headline>{t("quietHeadline")}</Headline>
      <Caption>{t("quietCaption")}</Caption>
    </div>
  );
}

function StreakSlide({ stats, t, locale }: { stats: WrappedStats; t: T; locale: Locale }) {
  const { longestStreak, busiestDay } = stats;
  return (
    <div className="flex flex-col gap-4">
      <Kicker>{t("streakKicker")}</Kicker>
      <motion.div {...rise(0.2)} className="flex items-baseline gap-3 text-white">
        <span className="text-8xl font-black">
          <AnimatedNumber value={longestStreak.days} />
        </span>
        <span className="text-3xl font-bold">{t("streakDays")}</span>
      </motion.div>
      {longestStreak.start && longestStreak.end && (
        <Caption delay={0.8}>
          {t("streakFrom", {
            from: formatDate(longestStreak.start, locale),
            to: formatDate(longestStreak.end, locale),
          })}
        </Caption>
      )}
      {busiestDay && (
        <motion.div {...rise(1.2)} className="mt-6 rounded-2xl bg-white/10 p-5 backdrop-blur">
          <p className="text-sm uppercase tracking-widest text-white/60">{t("biggestDay")}</p>
          <p className="text-2xl font-bold text-white">
            {t("dayCaption", {
              date: formatDate(busiestDay.date, locale),
              count: busiestDay.count,
            })}
          </p>
        </motion.div>
      )}
    </div>
  );
}

function heatLevel(count: number, max: number): number {
  if (count === 0 || max === 0) return 0;
  return Math.min(4, Math.ceil((count / max) * 4));
}

const HEAT_COLORS = ["rgba(255,255,255,0.08)", "#0e4429", "#006d32", "#26a641", "#39d353"];

function HeatmapSlide({ stats, t, locale }: { stats: WrappedStats; t: T; locale: Locale }) {
  // Cap the scale so a single huge day doesn't wash out the rest of the year.
  const sorted = stats.calendar.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const max = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const monthNames = locale === "id" ? ID_MONTHS : MONTHS;
  const shortMonth = new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    month: "short",
    timeZone: "UTC",
  });
  const headline = stats.busiestMonth === null
    ? t("activityCalendar")
    : t("mostActive", { month: monthNames[stats.busiestMonth] });

  return (
    <div className="flex flex-col gap-5">
      <Kicker>{t("glanceKicker")}</Kicker>
      <Headline>{headline}</Headline>
      <motion.div
        {...rise(0.35)}
        role="img"
        aria-label={t("activityCalendar")}
        className="grid grid-cols-6 gap-x-2 gap-y-3 rounded-2xl bg-black/25 p-3"
      >
        {monthNames.map((name, month) => {
          const first = new Date(Date.UTC(stats.year, month, 1));
          const offset = first.getUTCDay();
          const days = stats.calendar.filter((day) => Number(day.date.slice(5, 7)) === month + 1);
          const busiest = month === stats.busiestMonth;

          return (
            <div
              key={name}
              className={`rounded-sm px-0.5 pb-1 ${busiest ? "bg-emerald-300/10 ring-1 ring-emerald-300/80" : ""}`}
            >
              <p
                title={name}
                className={`mb-1 text-center text-[10px] leading-4 ${busiest ? "font-bold text-emerald-200" : "text-white/70"}`}
              >
                {shortMonth.format(first)}
              </p>
              <div className="grid aspect-[6/7] grid-cols-6 grid-rows-7 gap-px">
                {days.map((day) => {
                  const index = offset + Number(day.date.slice(8, 10)) - 1;
                  return (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.count}`}
                      className="rounded-px"
                      style={{
                        backgroundColor: HEAT_COLORS[heatLevel(day.count, max)],
                        gridColumn: Math.floor(index / 7) + 1,
                        gridRow: (index % 7) + 1,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </motion.div>
      <Caption delay={0.65}>
        {t("showedUp", { days: stats.activeDays, total: stats.daysInPeriod })}
      </Caption>
    </div>
  );
}

function RhythmSlide({ stats, t }: { stats: WrappedStats; t: T }) {
  const hasHours = stats.sampledCommits >= 10 && stats.peakHour !== null;
  const values = hasHours ? stats.hourHistogram : stats.weekdayTotals;
  const max = Math.max(1, ...values);
  const labels = hasHours
    ? [0, 6, 12, 18].map((h) => ({ label: formatHour(h), at: h }))
    : WEEKDAYS.map((d, i) => ({ label: d.slice(0, 3), at: i }));
  const peak = hasHours ? stats.peakHour : stats.busiestWeekday;

  return (
    <div className="flex flex-col gap-5">
      <Kicker>{t("rhythmKicker")}</Kicker>
      {hasHours ? (
        <Headline>
          {t("peakAt", { hour: formatHour(stats.peakHour!) })}
        </Headline>
      ) : (
        <Headline>
          {stats.busiestWeekday !== null
            ? t("peakDay", { day: WEEKDAYS[stats.busiestWeekday] })
            : t("everyDay")}
        </Headline>
      )}
      <div>
        <div className="flex h-36 items-end gap-[3px]">
          {values.map((v, i) => (
            <motion.div
              key={i}
              initial={{ height: 0 }}
              animate={{ height: `${(v / max) * 100}%` }}
              transition={{ delay: 0.4 + i * 0.03, duration: 0.6, ease: "easeOut" }}
              className={`min-w-0 flex-1 rounded-t ${i === peak ? "bg-amber-300" : "bg-white/40"}`}
            />
          ))}
        </div>
        <div className="relative mt-1 h-4 text-[10px] text-white/60">
          {labels.map(({ label, at }) => (
            <span
              key={label}
              className="absolute"
              style={{
                left: `${(at / values.length) * 100}%`,
                width: hasHours ? undefined : `${100 / values.length}%`,
                textAlign: hasHours ? undefined : "center",
              }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>
      {hasHours ? (
        <Caption delay={1.4}>
          {t("nightCaption", { night: pct(stats.nightShare), morning: pct(stats.morningShare) })}
        </Caption>
      ) : (
        <Caption delay={1.4}>{t("weekendCaption", { weekend: pct(stats.weekendShare) })}</Caption>
      )}
    </div>
  );
}

function LanguagesSlide({ stats, t }: { stats: WrappedStats; t: T }) {
  const [top] = stats.topLanguages;
  return (
    <div className="flex flex-col gap-5">
      <Kicker>{t("fluentKicker", { language: top.name })}</Kicker>
      <Headline>
        <span style={{ color: top.color }}>{top.name}</span>
      </Headline>
      <div className="flex flex-col gap-3">
        {stats.topLanguages.map((lang, i) => (
          <motion.div key={lang.name} {...rise(0.4 + i * 0.15)} className="flex flex-col gap-1">
            <div className="flex justify-between text-sm font-semibold text-white">
              <span>
                {i + 1}. {lang.name}
              </span>
              <span className="text-white/70">{pct(lang.share)}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(lang.share * 100, 2)}%` }}
                transition={{ delay: 0.6 + i * 0.15, duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ backgroundColor: lang.color }}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function ReposSlide({ stats, t }: { stats: WrappedStats; t: T }) {
  return (
    <div className="flex flex-col gap-5">
      <Kicker>{t("reposKicker")}</Kicker>
      <Headline>{t("reposHeadline")}</Headline>
      <ol className="flex flex-col gap-2">
        {stats.topRepos.map((repo, i) => (
          <motion.li
            key={`${repo.name}-${i}`}
            {...rise(0.4 + i * 0.15)}
            className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2.5 backdrop-blur"
          >
            <span className="w-6 text-2xl font-black text-white/40">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-white">
                {repo.isPrivate ? "🔒 " : ""}
                {repo.name}
              </p>
              <p className="text-sm text-white/70">
                {t("commitsCaption", { count: repo.commits.toLocaleString("en-US") })}
                {repo.language ? ` · ${repo.language}` : ""}
                {repo.stars > 0 ? ` · ★ ${repo.stars.toLocaleString("en-US")}` : ""}
              </p>
            </div>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

function CollaborationSlide({ stats, t }: { stats: WrappedStats; t: T }) {
  const tiles = [
    { label: t("commitsLabel"), value: stats.commits, emoji: "📦" },
    { label: t("pullRequestsLabel"), value: stats.pullRequests, emoji: "🚀" },
    { label: t("reviewsLabel"), value: stats.reviews, emoji: "👀" },
    { label: t("issuesLabel"), value: stats.issues, emoji: "🐛" },
  ];
  return (
    <div className="flex flex-col gap-5">
      <Kicker>{t("collabKicker")}</Kicker>
      <Headline>{t("collabHeadline")}</Headline>
      <div className="grid grid-cols-2 gap-3">
        {tiles.map((tile, i) => (
          <motion.div
            key={tile.label}
            {...rise(0.4 + i * 0.15)}
            className="rounded-2xl bg-white/10 p-5 backdrop-blur"
          >
            <p className="text-2xl">{tile.emoji}</p>
            <p className="text-4xl font-black text-white">
              <AnimatedNumber value={tile.value} />
            </p>
            <p className="text-sm text-white/70">{tile.label}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function PersonalitySlide({ personality, t }: { personality: Personality; t: T }) {
  const { insight } = personality;
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Kicker>{t("personalityKicker")}</Kicker>
      <motion.div
        initial={{ scale: 0, rotate: -25 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.25, type: "spring", stiffness: 150, damping: 13 }}
        className="grid size-32 place-items-center rounded-full bg-white/10 text-7xl shadow-[0_0_4rem_#ffffff40] ring-1 ring-white/30"
      >
        {personality.emoji}
      </motion.div>
      <Headline delay={0.55}>{personality.title}</Headline>
      <motion.p
        {...rise(0.85)}
        className="rounded-2xl bg-black/25 px-4 py-3 text-base text-white"
      >
        {insight ? t(insight.key, insight.values) : personality.description}
      </motion.p>
      {personality.badges.length > 0 && (
        <motion.div {...rise(1.1)} className="flex flex-wrap justify-center gap-2">
          {personality.badges.map((b) => (
            <span
              key={b.id}
              className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold text-white backdrop-blur"
            >
              {b.emoji} {b.label}
            </span>
          ))}
        </motion.div>
      )}
    </div>
  );
}

export function buildSlides(
  stats: WrappedStats,
  personality: Personality,
  summary: ReactNode,
  locale: Locale,
): SlideDefinition[] {
  const t = translator(locale);
  const [from, to] = personality.colors;
  const slides: SlideDefinition[] = [
    {
      id: "intro",
      background: "linear-gradient(160deg,#0f172a,#312e81 60%,#7c3aed)",
      content: <IntroSlide stats={stats} t={t} />,
    },
  ];

  if (stats.totalContributions === 0) {
    slides.push({
      id: "quiet",
      background: "linear-gradient(160deg,#020617,#1e293b)",
      content: <QuietYearSlide stats={stats} t={t} />,
    });
  } else {
    slides.push(
      {
        id: "contributions",
        background: "linear-gradient(160deg,#064e3b,#059669 60%,#a3e635)",
        content: <ContributionsSlide stats={stats} t={t} />,
      },
      {
        id: "streak",
        background: "linear-gradient(160deg,#7c2d12,#ea580c 55%,#facc15)",
        content: <StreakSlide stats={stats} t={t} locale={locale} />,
      },
      {
        id: "heatmap",
        background: "linear-gradient(160deg,#0d1117,#161b22 60%,#0e4429)",
        content: <HeatmapSlide stats={stats} t={t} locale={locale} />,
      },
      {
        id: "rhythm",
        background: "linear-gradient(160deg,#172554,#1d4ed8 60%,#38bdf8)",
        content: <RhythmSlide stats={stats} t={t} />,
      },
    );
    if (stats.topLanguages.length > 0) {
      slides.push({
        id: "languages",
        background: "linear-gradient(160deg,#18181b,#3f3f46)",
        content: <LanguagesSlide stats={stats} t={t} />,
      });
    }
    if (stats.topRepos.length > 0) {
      slides.push({
        id: "repos",
        background: "linear-gradient(160deg,#4a044e,#a21caf 60%,#f472b6)",
        content: <ReposSlide stats={stats} t={t} />,
      });
    }
    slides.push({
      id: "collaboration",
      background: "linear-gradient(160deg,#083344,#0891b2 60%,#2dd4bf)",
      content: <CollaborationSlide stats={stats} t={t} />,
    });
  }

  slides.push(
    {
      id: "personality",
      background: `linear-gradient(160deg,${from},${to})`,
      content: <PersonalitySlide personality={personality} t={t} />,
    },
    {
      id: "summary",
      background: "linear-gradient(160deg,#0f172a,#1e293b)",
      content: summary,
    },
  );
  return slides;
}
