"use client";

import { useState } from "react";
import {
  Award, CalendarCheck, Check, Clock, Flame, Lock, MessageCircle, MessageSquareText, Rocket, Share2, Star, Timer, Trophy, type LucideIcon,
} from "lucide-react";
import { PracticeChart } from "@/components/dashboard/PracticeChart";
import { Ring } from "@/components/dashboard/Ring";
import { TabHeader } from "@/components/dashboard/TabHeader";
import { TAB_TONE, tierOf } from "@/components/dashboard/looks";
import { TONE, type Tone } from "@/components/marketing/tones";
import type { Progress, Stats } from "@/lib/api";
import { addDays, localDay, startOfWeek, ymd } from "@/lib/dates";
import { STUDY_SECONDS, fmtTime, levelOf, levelPercent, plural, xpToNext } from "@/lib/progress";

const ICONS: Record<string, LucideIcon> = {
  first_step: Rocket, warm_up: Timer, on_a_roll: Flame, week: Trophy,
  chatterbox: MessageCircle, hour: Clock, level5: Star,
};
const HEX = { clipPath: "polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)" };
const WEEKS = 5; // shown in the streak calendar
const btn = "lift inline-flex min-h-12 items-center gap-2 rounded-full px-6 font-bold";

/** Progress: level, practice time per day, streak calendar and achievements. */
export function ProgressView({ s, stats, error, onOpenFeedback }: { s: Progress; stats: Stats | null; error: string | null; onOpenFeedback: () => void }) {
  const [shared, setShared] = useState(false);
  const level = levelOf(s.xp), left = xpToNext(s.xp), tier = tierOf(level);
  const share = async () => {
    const text = `I'm level ${level} on TalkMate!`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setShared(true); setTimeout(() => setShared(false), 2000); }
    } catch {}
  };

  const tiles: { icon: LucideIcon; tone: Tone; big: string; small: string }[] = [
    { icon: Timer, tone: "mint", big: stats ? fmtTime(stats.totalSeconds) : "…", small: "Total practice time" },
    { icon: Clock, tone: "azure", big: stats ? fmtTime(stats.activeDays ? Math.round(stats.totalSeconds / stats.activeDays) : 0) : "…", small: "Average on a day you practise" },
    { icon: CalendarCheck, tone: "blush", big: stats ? plural(stats.studiedDays, "day") : "…", small: "Reached the 3-minute goal" },
    { icon: Flame, tone: "coral", big: plural(s.streak, "day"), small: `Current streak. Longest: ${s.longest}` },
  ];

  return (
    <div className="mx-auto w-full max-w-[1240px]">
      <TabHeader tone={TAB_TONE.progress} title={`Level ${level}`} lead={`${left} XP more takes you to level ${level + 1}. Every message, sentence and lesson adds XP.`}
        compact aside={(
          <Ring value={levelPercent(s.xp)} size={136} small={92} thick={13} label={`Progress to level ${level + 1}`} text={`${left} XP left`}>
            <span className="block font-display text-xl font-extrabold leading-none sm:text-3xl">{s.xp}</span>
            <span className="block text-xs font-semibold sm:mt-1">XP<span className="hidden sm:inline"> in total</span></span>
          </Ring>
        )}>
        <button onClick={onOpenFeedback} className={`${btn} bg-canvas text-ink hover:bg-ink hover:text-canvas`}><MessageSquareText size={18} aria-hidden="true" /> Daily feedback</button>
        <button onClick={share} className={`${btn} border-2 border-night/40 hover:border-night hover:bg-night hover:text-snow`}>
          {shared ? <Check size={18} aria-hidden="true" /> : <Share2 size={18} aria-hidden="true" />} <span role="status">{shared ? "Copied" : "Share level"}</span>
        </button>
        <span className="flex items-center gap-2 text-sm font-bold"><span aria-hidden="true" className={`h-5 w-5 rounded-full bg-gradient-to-br ring-2 ring-night ${tier.medal}`} />{tier.name} tier</span>
      </TabHeader>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-danger/15 px-5 py-4 text-sm text-ink">{error}</p>}

      <ul className="mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-4">
        {tiles.map(({ icon: Icon, tone, big, small }, i) => (
          <li key={small} className={`bubble flex flex-col gap-5 p-5 ${i % 2 ? "tail-br" : "tail-bl"} ${TONE[tone]}`}>
            <Icon size={24} aria-hidden="true" />
            <p><span className="block font-display text-2xl font-extrabold leading-tight">{big}</span><span className="mt-1 block text-sm font-medium leading-snug">{small}</span></p>
          </li>
        ))}
      </ul>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <PracticeChart stats={stats} />
        <Calendar stats={stats} />
      </div>

      <section aria-labelledby="achievements" className="bubble tail-br mt-3 bg-surface p-5 sm:mt-4 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="achievements" className="font-display text-xl font-extrabold">Achievements</h2>
          {stats && <p className="text-sm text-muted">{stats.achievements.filter((a) => a.unlocked).length} of {stats.achievements.length} unlocked</p>}
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4 xl:grid-cols-7">
          {(stats?.achievements ?? []).map((a) => {
            const Icon = a.unlocked ? ICONS[a.id] ?? Star : Lock;
            return (
              <li key={a.id} className="flex flex-col items-center text-center">
                <span aria-hidden="true" style={HEX} className={`grid h-20 w-[5.5rem] place-items-center ${a.unlocked ? TONE.sun : "bg-surface-3 text-muted"}`}><Icon size={a.unlocked ? 32 : 22} /></span>
                <span className={`mt-3 font-bold leading-snug ${a.unlocked ? "" : "text-muted"}`}>{a.name}{!a.unlocked && <span className="sr-only"> (locked)</span>}</span>
                <span className="mt-1 text-pretty text-[0.8125rem] leading-snug text-muted">{a.description}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="certificates" className="bubble tail-bl mt-3 flex items-center gap-4 bg-surface p-5 sm:mt-4 sm:p-7">
        <span aria-hidden="true" className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl rounded-bl-[0.3rem] ${TONE.violet}`}><Award size={28} /></span>
        <div>
          <h2 id="certificates" className="font-display text-xl font-extrabold">Certificates</h2>
          <p className="mt-0.5 text-sm text-muted">No certificates yet. They will appear here once courses can be completed for one.</p>
        </div>
      </section>
    </div>
  );
}

function Calendar({ stats }: { stats: Stats | null }) {
  const today = localDay();
  const seconds = new Map((stats?.days ?? []).map((d) => [d.day, d.seconds]));
  const first = addDays(startOfWeek(new Date()), -7 * (WEEKS - 1));
  return (
    <section aria-labelledby="calendar" className="bubble tail-tr flex flex-col bg-surface p-5 sm:p-7">
      <h2 id="calendar" className="font-display text-xl font-extrabold">Streak calendar</h2>
      <p className="mt-1 text-sm text-muted">Practise at least 3 minutes a day to fill it in.</p>
      <ul className="my-auto grid grid-cols-7 gap-y-2.5 pt-6 text-center text-sm font-semibold" aria-label="The last five weeks">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <li key={d} aria-hidden="true" className="text-xs text-muted">{d}</li>)}
        {Array.from({ length: WEEKS * 7 }, (_, i) => {
          const d = addDays(first, i), key = ymd(d), secs = seconds.get(key) ?? 0;
          const studied = secs >= STUDY_SECONDS;
          return (
            <li key={key} title={secs ? fmtTime(secs) : "No practice"}
              className={`mx-auto grid h-9 w-9 place-items-center rounded-full ${studied ? TONE.coral : secs ? "border-2 border-coral-deep/70" : ""} ${key === today ? "ring-2 ring-ink ring-offset-2 ring-offset-surface" : ""} ${key > today ? "text-subtle" : ""}`}>
              {studied ? <><Check size={18} strokeWidth={3} aria-hidden="true" /><span className="sr-only">{d.getDate()}: goal reached</span></> : <>{d.getDate()}{secs > 0 && <span className="sr-only">: some practice</span>}</>}
            </li>
          );
        })}
      </ul>
      <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-coral" />Goal reached</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-coral-deep/70" />Some practice</span>
      </p>
    </section>
  );
}
