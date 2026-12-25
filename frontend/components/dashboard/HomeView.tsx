"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Crown, Flame, Lock, MessageSquareText, Play } from "lucide-react";
import { AdUnit } from "@/components/ads/AdUnit";
import { SpeakButton } from "@/components/marketing/Speak";
import { LANGUAGE_LOOK, TONE, helloIn } from "@/components/marketing/tones";
import type { Progress, Stats } from "@/lib/api";
import type { Course } from "@/lib/courses";
import { addDays, localDay, parseDay, startOfWeek, ymd } from "@/lib/dates";
import { LANGUAGE_PAGES } from "@/lib/languages";
import { MODES } from "@/lib/modes";
import { STUDY_SECONDS, clock, fmtTime, levelOf, levelPercent, plural, xpToNext } from "@/lib/progress";
import { Go } from "./Go";
import { ModeTile } from "./ModeTile";
import { Ring } from "./Ring";
import { tierOf } from "./looks";
import type { CoursePath } from "./useCoursePath";

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const TILES = [...MODES.filter((m) => m.id !== "photo"), ...MODES.filter((m) => m.id === "photo")]; // the wide photo tile closes the grid
const SIZE: Record<string, string> = { chat: "col-span-2 lg:row-span-2", photo: "col-span-2" };

const btn = "lift inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[0.9375rem] font-bold";
const blockTitle = "font-display text-xl font-extrabold leading-tight";

export function HomeView({ s, name, stats, statsError, course, path, onNav, onInvite, onFeedback, onLocked }: {
  s: Progress; name: string; stats: Stats | null; statsError: string | null; course: Course; path: CoursePath;
  onNav: (id: string) => void; onInvite: () => void; onFeedback: () => void; onLocked: (mode: string) => void;
}) {
  const lang = LANGUAGE_PAGES.find((l) => l.name === s.language);
  const look = LANGUAGE_LOOK[lang?.slug ?? "english"];
  // a different everyday phrase each day
  const phrase = lang && lang.phrases[Math.floor(parseDay(localDay()).getTime() / 86_400_000) % lang.phrases.length];

  return (
    <div className="mx-auto max-w-[1240px]">
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
        <header className={`bubble tail-bl flex flex-col justify-between gap-8 p-6 sm:p-9 md:col-span-2 lg:min-h-[21rem] ${TONE.violet}`}>
          <p className="font-semibold">{greeting()}</p>
          <div>
            <h1 className="max-w-[17ch] text-balance font-display text-[clamp(2.125rem,1.3rem+2.6vw,3.5rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">
              <span lang={lang?.code} dir="auto" className="said">{lang ? helloIn(lang) : "Hello"}</span> {name}, what will you practise today?
            </h1>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/chat" className={`${btn} bg-sun text-night hover:bg-ink hover:text-canvas`}><MessageSquareText size={18} aria-hidden="true" /> Start a chat</Link>
              <button onClick={() => onNav("learn")} className={`${btn} border-2 border-snow/40 text-snow hover:border-snow hover:bg-snow hover:text-night`}>Open my course</button>
            </div>
          </div>
        </header>

        <section aria-label={`${s.language} phrase of the day`} className="bubble tail-br relative min-h-64 overflow-hidden bg-surface-2">
          <Image src={`/site/lang/${lang?.slug ?? "english"}.jpg`} alt={look.alt} fill preload sizes="(min-width: 1024px) 26rem, 100vw" style={{ objectPosition: look.focus }} className="object-cover" />
          {phrase && (
            <div className={`pop bubble tail-bl absolute bottom-3 left-3 right-3 flex items-center gap-4 px-5 py-4 ${TONE[look.tone]}`}>
              <div className="min-w-0 flex-1">
                <h2 className="font-sans text-sm font-semibold tracking-normal">{phrase.meaning}</h2>
                <p lang={lang.code} dir="auto" className="mt-0.5 text-balance font-display text-2xl font-extrabold leading-tight">{phrase.text}</p>
                {phrase.roman && <p className="text-sm font-medium">{phrase.roman}</p>}
              </div>
              <SpeakButton text={phrase.text} language={s.language} className={look.tone === "violet" ? "bg-snow text-night" : "bg-canvas text-ink"} />
            </div>
          )}
        </section>

        <TodayBlock s={s} stats={stats} error={statsError} />
        <StreakBlock s={s} stats={stats} />
        <LevelBlock xp={s.xp} />

        <NextBlock course={course} path={path} premium={s.premium} onNav={onNav} onLocked={onLocked} />
        <button onClick={onFeedback} className={`lift bubble tail-br flex flex-col items-start justify-between gap-6 p-6 text-left md:col-span-2 lg:col-span-1 ${TONE.blush}`}>
          <span className="grid h-12 w-12 place-items-center rounded-2xl rounded-bl-[0.3rem] bg-canvas text-ink"><MessageSquareText size={22} aria-hidden="true" /></span>
          <span>
            <span className={`${blockTitle} flex items-center gap-2`}>Daily feedback <ArrowRight size={20} aria-hidden="true" /></span>
            <span className="mt-1.5 block text-pretty text-sm font-medium leading-snug">
              {s.today.length ? "See what went well today, and what to fix next." : "Practise something first, then get a short review here."}
            </span>
          </span>
        </button>
      </div>

      <section aria-labelledby="modes" className="pt-12 sm:pt-16">
        <h2 id="modes" className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Pick a way to practise</h2>
        <p className="mt-2 text-muted">Time spent in any mode counts towards your streak.</p>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[17.5rem] lg:grid-cols-4">
          {TILES.map((m) => <ModeTile key={m.id} m={m} locked={m.premium && !s.premium} onLocked={onLocked} className={SIZE[m.id]} />)}
          <li className={`bubble tail-br col-span-2 flex flex-col justify-between gap-6 p-6 sm:p-7 ${TONE.violet}`}>
            {s.premium ? (
              <>
                <div>
                  <h3 className="font-display text-2xl font-extrabold leading-tight">Not sure where to start?</h3>
                  <p className="mt-2 max-w-[38ch] text-pretty font-medium leading-snug">Explore picks something new from every mode each day.</p>
                </div>
                <button onClick={() => onNav("explore")} className={`${btn} self-start bg-sun text-night hover:bg-ink hover:text-canvas`}>See today's picks <ArrowRight size={18} aria-hidden="true" /></button>
              </>
            ) : (
              <>
                <div>
                  <h3 className="flex items-center gap-2.5 font-display text-2xl font-extrabold leading-tight"><Crown size={24} aria-hidden="true" className="fill-sun text-sun" /> Unlock all ten modes</h3>
                  <p className="mt-2 max-w-[38ch] text-pretty font-medium leading-snug">Calls, roleplays, debates, pronunciation checks and more with Premium.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button onClick={() => onLocked("Premium")} className={`${btn} bg-sun text-night hover:bg-ink hover:text-canvas`}>Get Premium</button>
                  <button onClick={onInvite} className={`${btn} border-2 border-snow/40 hover:border-snow hover:bg-snow hover:text-night`}>Invite friends</button>
                </div>
              </>
            )}
          </li>
        </ul>
        {/* ads are shown to free users only; Premium removes them */}
        {!s.premium && <AdUnit slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_DASHBOARD} className="mt-4" />}
      </section>
    </div>
  );
}

function TodayBlock({ s, stats, error }: { s: Progress; stats: Stats | null; error: string | null }) {
  const secs = stats?.days.find((d) => d.day === localDay())?.seconds ?? 0;
  const done = secs >= STUDY_SECONDS;
  return (
    <section className={`bubble tail-tl flex items-center gap-5 p-5 sm:p-6 ${TONE.sun}`}>
      <Ring value={(secs / STUDY_SECONDS) * 100} size={104} thick={13} label="Practice time today" text={`${fmtTime(secs)} of 3 minutes`}>
        {done ? <Check size={36} strokeWidth={3} /> : <span className="font-display text-2xl font-extrabold">{stats ? clock(secs) : "–"}</span>}
      </Ring>
      <div className="min-w-0">
        <h2 className={blockTitle}>{done ? "Done for today" : "3 minutes a day"}</h2>
        <p className="mt-1.5 text-pretty text-sm font-medium leading-snug">
          {error ? "Today's time couldn't be loaded." : !stats ? "Checking today's practice."
            : done ? `You practised for ${fmtTime(secs)}. Anything more is a bonus.`
            : `Practise ${clock(STUDY_SECONDS - secs)} more to ${s.streak ? "keep your streak going" : "start a streak"}.`}
        </p>
      </div>
    </section>
  );
}

function StreakBlock({ s, stats }: { s: Progress; stats: Stats | null }) {
  const monday = startOfWeek(new Date());
  const seconds = new Map((stats?.days ?? []).map((d) => [d.day, d.seconds]));
  return (
    <section className={`bubble tail-bl flex flex-col justify-between gap-4 p-5 sm:p-6 ${TONE.coral}`}>
      <div className="flex items-end justify-between gap-3">
        <h2 className="flex items-center gap-2.5 font-display text-3xl font-extrabold leading-none"><Flame size={30} aria-hidden="true" className="fill-night" />{plural(s.streak, "day")}</h2>
        <p className="text-sm font-semibold">Longest: {s.longest}</p>
      </div>
      <ul className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold" aria-label="This week">
        {DAYS.map((d, i) => {
          const key = ymd(addDays(monday, i));
          const studied = (seconds.get(key) ?? 0) >= STUDY_SECONDS;
          const today = key === localDay();
          return (
            <li key={d}>
              <span aria-hidden="true" className={`mx-auto grid aspect-square w-full max-w-9 place-items-center rounded-full ${studied ? "bg-canvas text-ink" : today ? "border-[3px] border-night" : "bg-night/20"}`}>
                {studied && <Check size={16} strokeWidth={3} />}
              </span>
              <span aria-hidden="true" className="mt-1 block">{d.slice(0, 2)}</span>
              <span className="sr-only">{d}{today ? " (today)" : ""}: {studied ? "goal reached" : "goal not reached"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function LevelBlock({ xp }: { xp: number }) {
  const level = levelOf(xp), tier = tierOf(level);
  return (
    <section className={`bubble tail-tr flex items-center gap-5 p-5 sm:p-6 ${TONE.azure}`}>
      <Ring value={levelPercent(xp)} size={104} thick={13} label={`Progress to level ${level + 1}`} text={`${xpToNext(xp)} XP left`}>
        <span className="font-display text-4xl font-extrabold">{level}</span>
      </Ring>
      <div className="min-w-0">
        <h2 className={blockTitle}>Level {level}</h2>
        <p className="mt-1.5 text-sm font-medium leading-snug">{xpToNext(xp)} XP to level {level + 1}</p>
        <p className="mt-2.5 flex w-fit items-center gap-2 rounded-full bg-canvas py-1 pl-1.5 pr-3 text-xs font-semibold text-ink">
          <span aria-hidden="true" className={`h-4 w-4 rounded-full bg-gradient-to-br ${tier.medal}`} />{tier.name}
        </p>
      </div>
    </section>
  );
}

/** The next unfinished exercise of the selected course. */
function NextBlock({ course, path, premium, onNav, onLocked }: { course: Course; path: CoursePath; premium: boolean; onNav: (id: string) => void; onLocked: (mode: string) => void }) {
  const { next, ready } = path;
  const shell = `lift bubble tail-tr flex w-full flex-col gap-5 overflow-hidden p-3 text-left sm:flex-row sm:items-stretch md:col-span-2 ${TONE.mint}`;
  const picture = (
    <span className="bubble tail-bl relative block min-h-40 shrink-0 overflow-hidden bg-night/15 sm:w-56">
      {ready && next?.unit.cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={next.unit.cover} alt="" className="zoom absolute inset-0 h-full w-full object-cover" />
      )}
      <span className="absolute inset-0 m-auto grid h-14 w-14 place-items-center rounded-full bg-canvas text-ink">
        {!premium && next ? <Lock size={22} aria-hidden="true" /> : <Play size={22} aria-hidden="true" className="translate-x-0.5 fill-ink" />}
      </span>
    </span>
  );
  const text = (title: string, line: string) => (
    <span className="flex min-w-0 flex-1 flex-col justify-between gap-4 px-3 pb-3 sm:py-3 sm:pl-0">
      <span>
        <span className="block text-sm font-semibold">{course.title}</span>
        <span className="mt-1 block text-balance font-display text-2xl font-extrabold leading-tight">{title}</span>
        <span className="mt-1.5 block text-sm font-medium">{line}</span>
      </span>
      <span className="flex items-center gap-3 text-sm font-bold">
        <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-night/20"><span className="block h-full rounded-full bg-night" style={{ width: `${path.percent}%` }} /></span>
        {ready ? `${path.done} of ${path.total} done` : ""}
      </span>
    </span>
  );
  if (ready && next) {
    return (
      <Go href={next.step.href} locked={!premium} onLocked={() => onLocked(next.step.modeTitle)} className={shell}>
        {picture}{text(`Next: ${next.step.title}`, `Unit ${next.unit.n}, ${next.unit.title}. ${next.step.modeTitle}.`)}
      </Go>
    );
  }
  const finished = ready && !next;
  return (
    <button onClick={() => onNav(finished ? "courses" : "learn")} className={shell}>
      {picture}{finished ? text("You finished this course", "Pick another one to keep going.") : text("Open your learning path", "A word, a sentence and a dialogue in every unit.")}
    </button>
  );
}
