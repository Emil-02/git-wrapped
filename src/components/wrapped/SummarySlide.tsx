"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Personality } from "@/lib/personality";
import { REPO_URL } from "@/lib/site";
import { formatHour, type WrappedStats } from "@/lib/stats";

interface Props {
  stats: WrappedStats;
  personality: Personality;
  tzOffset: number;
  includePrivate: boolean;
  onReplay: () => void;
}

const noopSubscribe = () => () => {};

export function SummarySlide({ stats, personality, tzOffset, includePrivate, onReplay }: Props) {
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState<"download" | "story" | "share" | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blobPromiseRef = useRef<Promise<Blob> | null>(null);
  const storyBlobPromiseRef = useRef<Promise<Blob> | null>(null);

  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const origin = isClient ? window.location.origin : "";
  const canNativeShare = isClient && "share" in navigator;
  const shareUrl = `${origin}/u/${stats.login}?tz=${tzOffset}`;
  const imageUrl = `/api/og/${stats.login}?tz=${tzOffset}${includePrivate ? "&private=1" : ""}`;
  const storyImageUrl = `${imageUrl}&format=story`;
  const fileName = `git-wrapped-${stats.login}-${stats.year}.png`;
  const storyFileName = `git-wrapped-${stats.login}-${stats.year}-story.png`;
  const article = /^[aeiou]/i.test(personality.title) ? "an" : "a";
  const identity = `Apparently I'm ${article} "${personality.title}" ${personality.emoji}`;
  const text =
    stats.totalContributions > 0
      ? `My ${stats.year} on GitHub: ${stats.totalContributions.toLocaleString("en-US")} contributions and a ${stats.longestStreak.days}-day streak. ${identity}\n\nGet your #GitWrapped 👇`
      : `${identity}\n\nGet your #GitWrapped 👇`;

  const flash = (message: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus(message);
    timerRef.current = setTimeout(() => setStatus(null), 2500);
  };

  const fetchImage = () => {
    if (!blobPromiseRef.current) {
      blobPromiseRef.current = fetch(imageUrl).then((res) => {
        if (!res.ok) {
          blobPromiseRef.current = null;
          throw new Error("Image generation failed");
        }
        return res.blob();
      });
    }
    return blobPromiseRef.current;
  };

  // Pre-warm the OG PNG so mobile native Share stays inside iOS Safari's gesture window.
  useEffect(() => {
    if (!isClient) return;
    fetchImage().catch(() => {});
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isClient, imageUrl]);

  const saveBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const download = async () => {
    if (busy) return;
    setBusy("download");
    try {
      flash("Rendering your card…");
      saveBlob(await fetchImage(), fileName);
      flash("Downloaded!");
    } catch {
      flash("Couldn't render the image, try again.");
    } finally {
      setBusy(null);
    }
  };

  const downloadStory = async () => {
    if (busy) return;
    setBusy("story");
    try {
      flash("Rendering your story…");
      if (!storyBlobPromiseRef.current) {
        storyBlobPromiseRef.current = fetch(storyImageUrl).then((res) => {
          if (!res.ok) {
            storyBlobPromiseRef.current = null;
            throw new Error("Story generation failed");
          }
          return res.blob();
        });
      }
      saveBlob(await storyBlobPromiseRef.current, storyFileName);
      flash("Story downloaded!");
    } catch {
      flash("Couldn't render the story, try again.");
    } finally {
      setBusy(null);
    }
  };

  const nativeShare = async () => {
    if (busy) return;
    setBusy("share");
    try {
      const blob = await fetchImage();
      const file = new File([blob], fileName, { type: "image/png" });
      const payload: ShareData = { text, url: shareUrl };
      if (navigator.canShare?.({ files: [file] })) payload.files = [file];
      await navigator.share(payload);
    } catch (error) {
      if ((error as Error).name !== "AbortError") flash("Sharing isn't supported here.");
    } finally {
      setBusy(null);
    }
  };

  const copyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const el = document.createElement("textarea");
        el.value = shareUrl;
        el.setAttribute("readonly", "");
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      flash("Link copied!");
    } catch {
      flash("Couldn't copy link.");
    }
  };

  const tweetUrl = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  const tiles = [
    { label: "Contributions", value: stats.totalContributions.toLocaleString("en-US") },
    { label: "Longest streak", value: `${stats.longestStreak.days}d` },
    { label: "Top language", value: stats.topLanguages[0]?.name ?? "—" },
    {
      label: "Peak hour",
      value: stats.sampledCommits >= 10 && stats.peakHour !== null ? formatHour(stats.peakHour) : "—",
    },
  ];

  const buttonClass =
    "rounded-full px-4 py-2.5 text-sm font-semibold transition hover:scale-105 active:scale-95";

  return (
    <div className="flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="rounded-3xl p-5 shadow-2xl"
        style={{
          background: `linear-gradient(140deg,${personality.colors[0]},${personality.colors[1]})`,
        }}
      >
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={stats.avatarUrl} alt="" className="h-12 w-12 rounded-full border-2 border-white/70" />
          <div className="min-w-0">
            <p className="truncate font-bold text-white">{stats.name}</p>
            <p className="text-sm text-white/70">@{stats.login} · {stats.year} Wrapped</p>
          </div>
        </div>
        <p className="mt-3 text-2xl font-black leading-tight text-white">
          {personality.emoji} {personality.title}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-xl bg-black/20 px-3 py-2">
              <p className="text-xs uppercase tracking-wider text-white/60">{t.label}</p>
              <p className="truncate text-xl font-bold text-white">{t.value}</p>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="flex flex-wrap justify-center gap-2"
      >
        <button
          onClick={download}
          disabled={busy !== null}
          className={`${buttonClass} bg-white text-slate-900 disabled:opacity-70`}
        >
          {busy === "download" ? "⏳ Saving…" : "⬇️ Download image"}
        </button>
        <button
          onClick={downloadStory}
          disabled={busy !== null}
          className={`${buttonClass} bg-fuchsia-500 text-white disabled:opacity-70`}
        >
          {busy === "story" ? "⏳ Saving…" : "📱 Story 9:16"}
        </button>
        {canNativeShare && (
          <button
            onClick={nativeShare}
            disabled={busy !== null}
            className={`${buttonClass} bg-emerald-400 text-slate-900 disabled:opacity-70`}
          >
            {busy === "share" ? "⏳ Preparing…" : "📤 Share"}
          </button>
        )}
        <a href={tweetUrl} target="_blank" rel="noreferrer" className={`${buttonClass} bg-black text-white ring-1 ring-white/20`}>
          𝕏 Post
        </a>
        <a href={linkedInUrl} target="_blank" rel="noreferrer" className={`${buttonClass} bg-[#0a66c2] text-white`}>
          LinkedIn
        </a>
        <button onClick={copyLink} className={`${buttonClass} bg-white/10 text-white`}>
          🔗 Copy link
        </button>
      </motion.div>

      <p className="-my-1 h-5 text-center text-sm text-white/80" aria-live="polite">
        {status}
      </p>

      <div className="flex flex-wrap justify-center gap-4 text-sm text-white/70">
        <button onClick={onReplay} className="underline-offset-4 hover:underline">
          ↺ Replay
        </button>
        <Link href="/" className="underline-offset-4 hover:underline">
          ✨ Wrap another dev
        </Link>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="underline-offset-4 hover:underline"
        >
          ★ Star on GitHub
        </a>
      </div>
    </div>
  );
}
