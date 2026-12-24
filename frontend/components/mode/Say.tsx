"use client";
import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { ErrorText } from "@/components/Modal";
import { ColoredSentence } from "@/components/PronunciationReview";
import type { PronunciationResult } from "@/lib/api";
import type { ModeId } from "@/lib/modes";
import { toneOf } from "./ModeShell";
import { HearButton, MicButton, NoListening, NoVoice, QUIET_BTN } from "./parts";

/** Long sentences get smaller letters, so the microphone stays on the screen. */
export const sayingSize = (text: string) => (text.length > 90 ? "text-xl sm:text-2xl" : text.length > 45 ? "text-2xl sm:text-3xl" : "text-3xl sm:text-5xl");

/** The sentence to read out loud, on the mode's colour. After the rating it turns dark, so the green and red words stand out. */
export function SayCard({ mode, lead, text, translation, result, lang, speaking, onPlay, onExplain, explained, children }: {
  mode: ModeId; lead?: ReactNode; text: string; translation: string | null; result: PronunciationResult | null; lang: string;
  speaking: boolean; onPlay: () => void; onExplain: () => void; explained?: boolean; children?: ReactNode;
}) {
  const chip = result ? "bg-surface-3 text-ink hover:bg-line/20" : "bg-canvas text-ink hover:bg-ink hover:text-canvas";
  return (
    <section className={`pop bubble tail-bl p-6 sm:p-9 ${result ? "bg-surface" : toneOf(mode)}`}>
      <p className="font-semibold">{lead ?? "Read out loud"}</p>
      <p lang={lang} dir="auto" className={`mt-3 text-balance font-display font-extrabold leading-tight ${sayingSize(text)}`}>{result ? <ColoredSentence r={result} /> : text}</p>
      {translation && <p className={`mt-4 text-lg font-medium leading-snug ${result ? "text-muted" : ""}`}><span className="sr-only">Translation: </span>{translation}</p>}
      <div className="mt-6 flex flex-wrap gap-2">
        <HearButton speaking={speaking} onClick={onPlay} className={chip} />
        <button type="button" onClick={onExplain} aria-expanded={explained} className={`lift inline-flex min-h-11 items-center gap-2.5 rounded-full px-4 text-sm font-bold ${chip}`}>
          <Info size={18} aria-hidden="true" /> Explain
        </button>
      </div>
      {children}
    </section>
  );
}

/** The microphone with what it hears above it, and Skip below. */
export function MicDock({ state, live, canListen, noVoice, language, error, onMic, onSkip }: {
  state: "idle" | "listening" | "evaluating"; live: string; canListen: boolean; noVoice: boolean; language: string; error: string | null; onMic: () => void; onSkip: () => void;
}) {
  return (
    <div className="mt-auto flex flex-col items-center pt-8">
      <div className="w-full">
        {noVoice && <NoVoice language={language} />}
        {!canListen && <NoListening />}
        <ErrorText text={error} />
      </div>
      <p className="mb-4 min-h-6 text-center font-semibold" aria-live="polite">
        {state === "listening" ? (live || "Listening… tap to stop") : state === "evaluating" ? "Checking your pronunciation…" : "Tap the mic and read the sentence"}
      </p>
      <MicButton state={state} disabled={state === "evaluating" || !canListen} label={state === "listening" ? "Stop recording" : "Start speaking"} onClick={onMic} />
      <button onClick={onSkip} disabled={state !== "idle"} className={`${QUIET_BTN} mt-4 !min-h-11 !px-5 text-sm`}>Skip</button>
    </div>
  );
}
