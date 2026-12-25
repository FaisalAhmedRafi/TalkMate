"use client";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { ErrorText } from "@/components/Modal";
import { Stars } from "@/components/PronunciationReview";
import { TONE } from "@/components/marketing/tones";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import type { ModeId } from "@/lib/modes";
import { toneOf } from "./ModeShell";
import { Preparing, ROUND_BTN } from "./parts";

/** The full-screen practice frame: Close, the title over a thick progress bar, and the sound controls. */
export function Stage({ mode, title, onClose, at, of, controls, wide, children }: {
  mode: ModeId; title: string; onClose: () => void; at?: number; of?: number; controls?: ReactNode; wide?: boolean; children: ReactNode;
}) {
  const bar = at !== undefined && !!of;
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-canvas/95 px-4 py-3 sm:gap-5 sm:px-6 sm:py-4">
        <button onClick={onClose} aria-label="Close" className={ROUND_BTN}><X size={20} aria-hidden="true" /></button>
        <div className="mx-auto w-full min-w-0 max-w-2xl">
          <div className={`flex items-baseline gap-3 ${bar ? "justify-between" : "justify-center"}`}>
            <h1 className="truncate font-display text-base font-extrabold sm:text-lg">{title}</h1>
            {bar && <span className="shrink-0 text-sm font-bold tabular-nums">{at}<span className="text-muted"> / {of}</span></span>}
          </div>
          {bar && (
            <div role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={of} aria-valuenow={at} className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-surface-2">
              <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${toneOf(mode)}`} style={{ width: `${(at / of) * 100}%` }} />
            </div>
          )}
        </div>
        <div className="flex shrink-0 gap-2">{controls ?? <ThemeToggle className={ROUND_BTN} />}</div>
      </header>
      <main className={`mx-auto flex w-full flex-1 flex-col px-4 pb-6 pt-2 sm:px-6 sm:pt-4 ${wide ? "max-w-[1180px]" : "max-w-3xl"}`}>{children}</main>
    </div>
  );
}

/** The end of a Sentence, Word or Dialogue lesson: the result on a coloured block, then every line with its stars. */
export function LessonResult({ lead, empty, saved, saveError, passedTitle, need, lines, lang, children }: {
  lead?: ReactNode; empty: { title: string; text: string } | null; saved: { average: number; passed: boolean } | null; saveError: string | null;
  passedTitle: string; need: string; lines: { text: string; score: number | null }[]; lang: string; children: ReactNode;
}) {
  const passed = !empty && !!saved?.passed;
  return (
    <div className="my-auto w-full py-4">
      {!empty && !saved && !saveError ? <div className="flex min-h-48"><Preparing text="Saving your result…" /></div> : (
        <div className={`pop bubble tail-bl p-7 sm:p-10 ${empty ? "bg-surface-2" : TONE[passed ? "mint" : "sun"]}`}>
          {lead}
          <h2 className="text-balance font-display text-3xl font-extrabold leading-tight sm:text-5xl">{empty ? empty.title : saved ? (passed ? passedTitle : "Keep practising") : "Not saved"}</h2>
          {empty && <p className="mt-3 text-muted">{empty.text}</p>}
          {!empty && saved && (
            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Stars n={Math.round(saved.average)} size={36} on="fill-night text-night" off="fill-night/20 text-night/20" />
              <span className="font-display text-2xl font-extrabold">{saved.average.toFixed(1)} of 5</span>
            </p>
          )}
          {!empty && saved && !passed && <p className="mt-3 font-medium">{need}</p>}
          {saveError && <div className="rounded-2xl bg-canvas p-4 pt-1"><ErrorText text={saveError} /></div>}
        </div>
      )}
      <ul className="mt-3 space-y-2">
        {lines.map((l, i) => (
          <li key={i} className="flex items-center justify-between gap-4 rounded-2xl bg-surface px-5 py-4">
            <span lang={lang} className="font-medium">{l.text}</span>
            {l.score !== null ? <Stars n={l.score} size={16} /> : <span className="shrink-0 text-sm text-muted">Skipped</span>}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-3 [&>*]:flex-1">{children}</div>
    </div>
  );
}

