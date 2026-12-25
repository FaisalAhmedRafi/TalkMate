"use client";
import { useId, useRef, type ReactNode } from "react";
import { Loader2, Mic, Settings, Square, Volume2, VolumeX } from "lucide-react";
import { ErrorText } from "@/components/Modal";
import { Bars } from "@/components/marketing/Speak";
import { ThemeMenuItem } from "@/components/theme/ThemeToggle";
import type { SentencePrefs } from "@/lib/sentence";

// Buttons of the mode pages: the main one, a quiet one, one for coloured blocks and the round icon button.
const base = "lift inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-center font-bold disabled:pointer-events-none disabled:opacity-40";
export const MAIN_BTN = `${base} bg-sun text-night hover:bg-ink hover:text-canvas`;
export const QUIET_BTN = `${base} bg-surface-2 text-ink hover:bg-surface-3`;
export const DARK_BTN = `${base} bg-canvas text-ink hover:bg-ink hover:text-canvas`;
export const ROUND_BTN = "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface-2 text-ink transition-colors hover:bg-surface-3 disabled:opacity-40";
export const ROUND_DARK = "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-canvas text-ink transition-colors hover:bg-ink hover:text-canvas disabled:opacity-40";

/** The whole screen while a mode loads the learner's progress, or a way to try again. */
export function ModeLoading({ error }: { error: string | null }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-canvas px-6 text-center text-ink">
      {error ? (
        <>
          <p role="alert" className="max-w-[40ch] text-lg">{error}</p>
          <button onClick={() => location.reload()} className={MAIN_BTN}>Try again</button>
        </>
      ) : <Preparing text="Loading…" />}
    </div>
  );
}

/** Sound bars in a bubble with what is going on: used wherever the learner waits for the AI. */
export const Preparing = ({ text }: { text: string }) => (
  <p role="status" className="speaking bubble tail-bl m-auto flex items-center gap-3 bg-surface-2 px-6 py-5 font-semibold"><Bars /> {text}</p>
);

/** Something could not be loaded: what happened, Try again and Back. */
export const LoadFailed = ({ text, onRetry, onBack }: { text: string; onRetry: () => void; onBack: () => void }) => (
  <div className="m-auto max-w-md text-center">
    <ErrorText text={text} />
    <div className="mt-5 flex flex-wrap justify-center gap-3">
      <button onClick={onRetry} className={MAIN_BTN}>Try again</button>
      <button onClick={onBack} className={QUIET_BTN}>Back</button>
    </div>
  </div>
);

export const Notice = ({ children }: { children: ReactNode }) => (
  <p className="mb-3 rounded-2xl rounded-tl-[0.3rem] bg-sun/15 px-4 py-3 text-sm font-medium leading-snug text-sun-deep">{children}</p>
);
export const NoVoice = ({ language }: { language: string }) => <Notice>Your browser has no {language} voice installed, so the audio may not play.</Notice>;
export const NoListening = () => <Notice>Speech recognition isn&apos;t supported in this browser. Use Chrome or Edge to practise speaking.</Notice>;

/** The big microphone: yellow, red while it records, a spinner while the answer is checked. */
export function MicButton({ state, disabled, label, onClick, big = true }: {
  state: "idle" | "listening" | "evaluating"; disabled?: boolean; label: string; onClick: () => void; big?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label}
      className={`grid shrink-0 place-items-center rounded-full transition-colors disabled:cursor-not-allowed ${big ? "h-20 w-20" : "h-14 w-14"} ${
        state === "listening" ? "rec bg-danger text-canvas" : state === "evaluating" ? "bg-surface-3 text-ink" : "lift bg-sun text-night hover:bg-ink hover:text-canvas disabled:pointer-events-none disabled:opacity-40"}`}>
      {state === "evaluating" ? <Loader2 className="animate-spin" size={big ? 30 : 22} aria-hidden="true" />
        : state === "listening" ? <Square size={big ? 26 : 18} className="fill-current" aria-hidden="true" />
        : <Mic size={big ? 32 : 22} aria-hidden="true" />}
    </button>
  );
}

export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="flex min-h-12 w-full items-center justify-between gap-4 rounded-2xl px-3 text-left font-semibold transition-colors hover:bg-surface-3">
      {label}
      <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-mint" : "bg-line/20"}`}>
        <span className={`absolute left-1 top-1 h-5 w-5 rounded-full transition-transform ${on ? "translate-x-5 bg-night" : "bg-ink"}`} />
      </span>
    </button>
  );
}

/** A round button with a small panel under it. A native popover: Escape and a tap outside close it, and so does an action inside (switches keep it open). */
export function Drop({ label, icon, dark, children }: { label: string; icon: ReactNode; dark?: boolean; children: ReactNode }) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={label} className={dark ? ROUND_DARK : ROUND_BTN}>{icon}</button>
      <div ref={panel} id={id} popover="auto" className="drop bubble tail-tr w-[min(20rem,calc(100vw-2rem))] border border-line/10 bg-surface-2 p-2 text-[0.9375rem] text-ink shadow-pop"
        onClick={(e) => { if ((e.target as Element).closest("button:not([role=switch])")) panel.current?.hidePopover(); }}>
        {children}
      </div>
    </>
  );
}

export function SoundButton({ on, onToggle, dark }: { on: boolean; onToggle: () => void; dark?: boolean }) {
  return (
    <button type="button" onClick={onToggle} aria-label={on ? "Turn off automatic audio" : "Turn on automatic audio"} className={dark ? ROUND_DARK : ROUND_BTN}>
      {on ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
    </button>
  );
}

/** Sound on/off, and the two speech settings (with light or dark) that Sentence, Word, Dialogue and Flashcards share. */
export function VoiceControls({ prefs, onPrefs, onStop }: { prefs: SentencePrefs; onPrefs: (patch: Partial<SentencePrefs>) => void; onStop: () => void }) {
  return (
    <>
      <SoundButton on={prefs.autoplay} onToggle={() => { onPrefs({ autoplay: !prefs.autoplay }); onStop(); }} />
      <Drop label="Settings" icon={<Settings size={20} aria-hidden="true" />}>
        <Switch label="Slow speech" on={prefs.slow} onChange={(slow) => onPrefs({ slow })} />
        <Switch label="Show translation" on={prefs.showTranslation} onChange={(showTranslation) => onPrefs({ showTranslation })} />
        <ThemeMenuItem />
      </Drop>
    </>
  );
}

/** "Hear it": sound bars that move while the sentence is read aloud. */
export function HearButton({ speaking, onClick, label, children = "Replay", className = "bg-surface-3 text-ink hover:bg-line/20" }: {
  speaking: boolean; onClick: () => void; label?: string; children?: ReactNode; className?: string;
}) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`lift inline-flex min-h-11 items-center gap-2.5 rounded-full px-4 text-sm font-bold ${speaking ? "speaking" : ""} ${className}`}>
      {speaking ? <Bars /> : <Volume2 size={18} aria-hidden="true" />} {children}
    </button>
  );
}

/** Credit line for a stock photo. */
export const PhotoCredit = ({ image }: { image: { credit: string; creditUrl: string; source?: string; sourceUrl?: string } }) => (
  <p className="mt-3 text-center text-xs text-muted">
    Photo by <a href={image.creditUrl} target="_blank" rel="noreferrer" className="underline">{image.credit}</a> on{" "}
    <a href={image.sourceUrl ?? "https://www.pexels.com"} target="_blank" rel="noreferrer" className="underline">{image.source ?? "Pexels"}</a>
  </p>
);
