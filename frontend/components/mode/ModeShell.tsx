"use client";
import { ViewTransition, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { ErrorText } from "@/components/Modal";
import { Sidebar, TabBar } from "@/components/dashboard/Nav";
import { Ring } from "@/components/dashboard/Ring";
import { TabHeader } from "@/components/dashboard/TabHeader";
import { MODE_LOOK } from "@/components/dashboard/looks";
import { TONE } from "@/components/marketing/tones";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { CoverFallback } from "@/components/ui/Glyph";
import type { Progress } from "@/lib/api";
import { MODES, type ModeId } from "@/lib/modes";
import { MAIN_BTN, Preparing } from "./parts";

export const toneOf = (mode: ModeId) => TONE[MODE_LOOK[mode].tone];
const titleOf = (mode: ModeId) => MODES.find((m) => m.id === mode)!.title;

/** The dashboard's navigation around a mode's grid and intro pages, with a way back on top. */
export function ModeShell({ progress, back, backLabel, children }: { progress: Progress; back: string; backLabel: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Sidebar active="" language={progress.language} level={progress.level} />
      <TabBar active="" />
      <main className="px-4 pb-28 pt-4 md:pb-12 md:pl-[104px] md:pr-6 lg:pl-[256px] lg:pr-8 lg:pt-6">
        <div className="mx-auto w-full max-w-[1240px]">
          <div className="mb-4 flex justify-between gap-3">
            <Link href={back} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface pl-3 pr-5 text-sm font-bold transition-colors hover:bg-surface-2">
              <ArrowLeft size={18} aria-hidden="true" /> {backLabel}
            </Link>
            <ThemeToggle />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

/** A mode's home: the coloured header with a ring for what is done, then its grid. "next" is a shortcut to the first open exercise. */
export function ModeHome({ mode, progress, lead, done, total, unit, next, error, onRetry, loading, credit, children }: {
  mode: ModeId; progress: Progress; lead: string; done: number; total: number; unit: string; next?: { href: string; label: string } | null;
  error: string | null; onRetry: () => void; loading: boolean; credit?: "photos" | "wikipedia"; children: ReactNode;
}) {
  const pct = total ? (done / total) * 100 : 0;
  return (
    <ModeShell progress={progress} back="/dashboard" backLabel="Home">
      <TabHeader tone={MODE_LOOK[mode].tone} title={titleOf(mode)} lead={lead} compact
        aside={!loading && !error && (
          <Ring value={pct} size={132} small={76} label={`${titleOf(mode)} progress`} text={`${done} of ${total} ${unit}`}>
            <span className="block font-display text-lg font-extrabold leading-none tabular-nums sm:text-3xl">{done}</span>
            <span className="block text-[11px] font-semibold sm:text-sm">of {total}</span>
          </Ring>
        )}>
        {next && <Link href={next.href} className="lift inline-flex min-h-12 items-center rounded-full bg-canvas px-6 font-bold text-ink hover:bg-ink hover:text-canvas">{next.label}</Link>}
      </TabHeader>

      {error && (
        <div className="mt-4">
          <ErrorText text={error} />
          <button onClick={onRetry} className={`${MAIN_BTN} mt-4`}>Try again</button>
        </div>
      )}
      {loading && !error && <div className="flex min-h-[40vh]"><Preparing text="Loading…" /></div>}
      <div className="mt-3 sm:mt-4">{children}</div>
      {!loading && credit === "photos" && <p className="mt-8 text-center text-xs text-muted">Photos from <a href="https://pixabay.com" target="_blank" rel="noreferrer" className="underline">Pixabay</a> and <a href="https://www.pexels.com" target="_blank" rel="noreferrer" className="underline">Pexels</a></p>}
      {!loading && credit === "wikipedia" && <p className="mt-8 text-center text-xs text-muted">Pictures from <a href="https://www.wikipedia.org" target="_blank" rel="noreferrer" className="underline">Wikipedia</a></p>}
    </ModeShell>
  );
}

/** A stock photo that fills its parent, or a line icon when there is none or it cannot be loaded. */
export function Cover({ src, seed, title, mode, eager, size = 48 }: { src?: string | null; seed: string; title: string; mode: ModeId; eager?: boolean; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  return src && failed !== src
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={src} alt="" loading={eager ? "eager" : "lazy"} onError={() => setFailed(src)} className="zoom absolute inset-0 h-full w-full object-cover" />
    : <span className="absolute inset-0"><CoverFallback seed={seed} title={title} mode={mode} size={size} /></span>;
}

export const TileGrid = ({ children }: { children: ReactNode }) => <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">{children}</ul>;

/** One exercise as a picture with its title in a bubble. The picture grows into the intro page (same view-transition name there). */
export function PictureTile({ mode, id, i, title, sub, tag, done, label, children }: {
  mode: ModeId; id: string; i: number; title: string; sub?: string; tag?: string; done?: boolean; label: string; children: ReactNode;
}) {
  return (
    <li className={i < 8 ? "pop" : "reveal"} style={{ "--i": i } as React.CSSProperties}>
      <Link href={`/${mode}/${id}`} aria-label={label} className="group relative block aspect-[4/5] sm:aspect-square">
        <ViewTransition name={`${mode}-${id}`} share="morph" default="none">
          <span className={`bubble absolute inset-0 block overflow-hidden bg-surface-2 ${i % 2 ? "tail-br" : "tail-bl"}`}>{children}</span>
        </ViewTransition>
        {tag && <span className="absolute left-2 top-2 rounded-full bg-canvas px-3 py-1.5 text-xs font-bold leading-none text-ink sm:left-3 sm:top-3">{tag}</span>}
        {done && <span className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-mint text-night sm:right-3 sm:top-3"><Check size={20} strokeWidth={3} aria-hidden="true" /></span>}
        <span className={`swell bubble tail-bl absolute bottom-2 left-2 max-w-[calc(100%-1rem)] px-3 py-2.5 sm:bottom-3 sm:left-3 sm:px-4 sm:py-3 ${toneOf(mode)}`}>
          <span lang="en" className="block hyphens-auto font-display text-sm font-extrabold leading-tight min-[360px]:text-base sm:text-lg">{title}</span>
          {sub && <span className="mt-0.5 block text-xs font-semibold sm:text-sm">{sub}</span>}
        </span>
      </Link>
    </li>
  );
}

/** One exercise before it starts: the picture beside a block in the mode's colour with the text, the facts and the buttons. */
export function ModeIntro({ mode, progress, id, backLabel, title, picture, facts, error, actions, children }: {
  mode: ModeId; progress: Progress; id: string; backLabel: string; title?: string; picture: ReactNode; facts?: string[]; error?: string | null; actions: ReactNode; children: ReactNode;
}) {
  return (
    <ModeShell progress={progress} back={`/${mode}`} backLabel={backLabel}>
      {error ? <ErrorText text={error} /> : !title ? <div className="flex min-h-[60vh]"><Preparing text="Loading…" /></div> : (
        <div className="grid gap-3 sm:gap-4 lg:min-h-[34rem] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <ViewTransition name={`${mode}-${id}`} share="morph" default="none">
            <div className="bubble tail-br relative aspect-[4/3] overflow-hidden bg-surface-2 sm:aspect-[16/9] lg:aspect-auto">{picture}</div>
          </ViewTransition>
          <section className={`pop bubble tail-tl flex flex-col p-6 sm:p-8 lg:p-10 ${toneOf(mode)}`}>
            <p className="font-bold">{titleOf(mode)}</p>
            <h1 className="mt-2 text-balance font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl xl:text-5xl">{title}</h1>
            <div className="mt-4 max-w-[56ch] text-pretty font-medium leading-relaxed">{children}</div>
            {facts && <ul className="mt-5 flex flex-wrap gap-2 text-sm font-semibold">{facts.map((f) => <li key={f} className="rounded-full border-2 border-current px-3 py-1">{f}</li>)}</ul>}
            <div className="mt-8 lg:mt-auto lg:pt-8">{actions}</div>
          </section>
        </div>
      )}
    </ModeShell>
  );
}

/** "3 messages saved. Start over" under a button that continues a saved conversation. */
export const SavedNote = ({ count, onRestart }: { count: number; onRestart: () => void }) => count > 0 && (
  <p className="mt-2 text-sm font-medium">
    {count} {count === 1 ? "message" : "messages"} saved.{" "}
    <button onClick={onRestart} className="min-h-10 font-bold underline underline-offset-4 hover:no-underline">Start over</button>
  </p>
);

/** One numbered unit of exercises with how many are done. Units far down the page are drawn when they come near (content-visibility). */
export function UnitCard({ mode, number, title, done, total, children }: { mode: ModeId; number: number; title?: string; done: number; total: number; children: ReactNode }) {
  return (
    <section aria-label={`Unit ${number}${title ? `: ${title}` : ""}`} className={`bubble tail-tl bg-surface p-4 sm:p-5 ${number > 3 ? "later" : ""}`}>
      <div className="mb-4 flex items-center gap-3">
        <span className={`rounded-2xl rounded-bl-[0.3rem] px-3.5 py-1.5 font-display font-extrabold ${toneOf(mode)}`}>Unit {number}</span>
        {title && <h2 className="min-w-0 flex-1 font-display text-lg font-extrabold leading-tight sm:text-xl">{title}</h2>}
        <span className={`ml-auto flex items-center gap-1.5 text-sm font-bold tabular-nums ${done === total ? "text-mint-deep" : "text-muted"}`}>
          {done === total && <Check size={16} strokeWidth={3} aria-hidden="true" />}{done} / {total}
        </span>
      </div>
      {children}
    </section>
  );
}
