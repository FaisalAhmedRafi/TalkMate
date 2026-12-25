"use client";

import { useMemo, useState } from "react";
import type { Stats } from "@/lib/api";
import { addDays, localDay, parseDay, shortDate, startOfWeek, ymd } from "@/lib/dates";
import { STUDY_SECONDS, fmtTime } from "@/lib/progress";

type Range = "7" | "28" | "all";
type Bar = { key: string; tick: string; label: string; seconds: number };

const RANGES: [Range, string][] = [["7", "7 days"], ["28", "28 days"], ["all", "All time"]];
const TOPS = [6, 10, 20, 30, 40, 60, 90, 120, 180, 240, 360, 480, 720, 1000, 1500, 2000, 3000]; // minutes: heights of the axis that halve into round numbers
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function barsFor(range: Range, seconds: Map<string, number>, firstDay?: string): { bars: Bar[]; weekly: boolean } {
  const today = parseDay(localDay());
  let from = addDays(today, range === "28" ? -27 : -6);
  if (range === "all" && firstDay && parseDay(firstDay) < from) from = parseDay(firstDay);
  const days: Date[] = [];
  for (let d = from; d <= today; d = addDays(d, 1)) days.push(d);

  if (days.length <= 42) {
    return { weekly: false, bars: days.map((d) => ({ key: ymd(d), tick: days.length <= 7 ? WEEKDAY[d.getDay()] : shortDate(d), label: `${WEEKDAY[d.getDay()]}, ${shortDate(d)}`, seconds: seconds.get(ymd(d)) ?? 0 })) };
  }
  // a long history is added up per week, otherwise the bars get too thin to read
  const weeks = new Map<string, Bar>();
  for (const d of days) {
    const monday = startOfWeek(d), key = ymd(monday);
    const bar = weeks.get(key) ?? { key, tick: shortDate(monday), label: `Week of ${shortDate(monday)}`, seconds: 0 };
    bar.seconds += seconds.get(ymd(d)) ?? 0;
    weeks.set(key, bar);
  }
  return { weekly: true, bars: [...weeks.values()] };
}

/** Practice time per day as bars, with the daily goal as a line. */
export function PracticeChart({ stats }: { stats: Stats | null }) {
  const [range, setRange] = useState<Range>("7");
  const [over, setOver] = useState<number | null>(null);
  const { bars, weekly } = useMemo(
    () => barsFor(range, new Map((stats?.days ?? []).map((d) => [d.day, d.seconds])), stats?.days[0]?.day), [range, stats]);

  const best = bars.reduce((b, x, i) => (x.seconds > bars[b].seconds ? i : b), 0);
  const most = bars[best].seconds / 60;
  const top = TOPS.find((t) => t >= most) ?? Math.ceil(most / 1000) * 1000;
  const goal = STUDY_SECONDS / 60;
  const every = Math.ceil(bars.length / 7); // at most seven dates under the bars, half of them on a phone
  const tick = (i: number) => { const back = (bars.length - 1 - i) / every; return back % 1 ? null : bars.length > 7 && back % 2 ? "hidden sm:block" : ""; };
  const shown = over ?? (bars[best].seconds ? best : null); // the best day is labelled until you point at another one
  const at = shown === null ? 0 : ((shown + 0.5) / bars.length) * 100;

  return (
    <section aria-labelledby="practice-time" className="bubble tail-tl bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="practice-time" className="font-display text-xl font-extrabold">Practice time</h2>
          <p className="mt-1 text-sm text-muted">Minutes per {weekly ? "week" : "day"}</p>
        </div>
        <div role="group" aria-label="Time range" className="flex rounded-full bg-canvas p-1">
          {RANGES.map(([k, label]) => (
            <button key={k} aria-pressed={range === k} onClick={() => { setRange(k); setOver(null); }}
              className={`min-h-9 rounded-full px-3.5 text-sm font-semibold transition-colors ${range === k ? "bg-mint text-night" : "text-muted hover:text-ink"}`}>{label}</button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-[2rem_minmax(0,1fr)_4.25rem] text-xs text-muted" aria-hidden="true">
        <div className="relative h-56 tabular-nums">
          {[top, top / 2, 0].map((t, i) => <span key={t} className="absolute right-2 -translate-y-1/2" style={{ top: `${i * 50}%` }}>{t}</span>)}
        </div>
        <div className="relative h-56" onPointerLeave={() => setOver(null)}>
          {[0, 50, 100].map((y) => <span key={y} className="absolute inset-x-0 h-px bg-line/10" style={{ top: `${y}%` }} />)}
          <div className="absolute inset-0 flex">
            {bars.map((b, i) => (
              <span key={b.key} onPointerEnter={() => setOver(i)} onPointerDown={() => setOver(i)} className="flex h-full min-w-0 flex-1 items-end justify-center px-px">
                <span style={{ height: `${(b.seconds / 60 / top) * 100}%` }} className={`grow w-full max-w-6 rounded-t transition-colors ${over === i ? "bg-ink" : "bg-mint-deep"}`} />
              </span>
            ))}
          </div>
          {!weekly && (
            <span className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-muted" style={{ top: `${100 - (goal / top) * 100}%` }}>
              <span className="absolute left-full top-0 -translate-y-1/2 whitespace-nowrap pl-1.5 font-semibold">Goal {goal} min</span>
            </span>
          )}
          {shown !== null && (
            <span className="pointer-events-none absolute z-10 whitespace-nowrap rounded-2xl rounded-bl-[0.3rem] bg-ink px-3 py-1.5 text-center text-canvas"
              style={{ left: `${at}%`, bottom: `calc(${(bars[shown].seconds / 60 / top) * 100}% + 0.5rem)`, transform: `translateX(-${at}%)` }}>
              <b className="block text-sm">{fmtTime(bars[shown].seconds)}</b>{bars[shown].label}
            </span>
          )}
          {stats && !bars[best].seconds && <p className="absolute inset-x-0 top-1/3 text-center text-sm">No practice in this period yet</p>}
        </div>
        <span className="col-start-1" />
        <div className="mt-2 flex">
          {bars.map((b, i) => <span key={b.key} className="relative h-4 min-w-0 flex-1">{tick(i) !== null && <span className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap ${tick(i)}`}>{b.tick}</span>}</span>)}
        </div>
      </div>

      <details className="group mt-5 text-sm">
        <summary className="w-fit cursor-pointer font-semibold text-muted hover:text-ink">Show as a table</summary>
        <div className="mt-3 max-h-64 overflow-y-auto rounded-2xl bg-canvas px-4 py-2">
          <table className="w-full text-left">
            <caption className="sr-only">Practice time per {weekly ? "week" : "day"}. The daily goal is {goal} minutes.</caption>
            <thead><tr className="text-muted"><th scope="col" className="py-2 font-semibold">{weekly ? "Week" : "Day"}</th><th scope="col" className="py-2 text-right font-semibold">Practice</th></tr></thead>
            <tbody>{[...bars].reverse().map((b) => <tr key={b.key} className="border-t border-line/10"><th scope="row" className="py-2 font-medium">{b.label}</th><td className="py-2 text-right tabular-nums">{b.seconds ? fmtTime(b.seconds) : "None"}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
