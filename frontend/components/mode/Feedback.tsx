"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { AlertTriangle, Check, Languages, Loader2 } from "lucide-react";
import type { Msg } from "@/lib/api";
import { HearButton } from "./parts";

/** The AI's verdict on one message. Call Mode has no translation. */
export type Verdict = { correct: boolean; corrected: string; explanation: string; translation?: string };
/** Reviews are keyed by the message's index in the conversation. */
export type Review<T extends Verdict = Verdict & { translation: string }> = { state: "loading" } | { state: "error"; error: string } | { state: "done"; data: T };
export type Reviews = Record<number, Review<Verdict>>;

/** Smooth, unless the learner asked the system for less motion. */
export const scrollMode = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");

const pill = "inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 text-xs font-bold";
const VerdictPill = ({ correct }: { correct: boolean }) => (
  <span className={`${pill} text-canvas ${correct ? "bg-mint" : "bg-sun"}`}>
    {correct ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <AlertTriangle size={14} aria-hidden="true" />} {correct ? "Correct" : "Can be improved"}
  </span>
);

/** The small status under a learner's bubble: checking, correct or needs a fix. */
export function ReviewBadge({ r, onOpen }: { r?: Review<Verdict>; onOpen: () => void }) {
  if (!r) return null;
  return (
    <button onClick={onOpen} className="flex min-h-10 items-center rounded-full" aria-label={`${r.state === "loading" ? "Checking" : r.state === "error" ? "Couldn't check" : r.data.correct ? "Correct" : "Can be improved"}. Open the feedback for this message`}>
      {r.state === "loading" ? <span className={`${pill} bg-surface-2 text-muted`}><Loader2 size={14} className="animate-spin" aria-hidden="true" /> Checking…</span>
        : r.state === "error" ? <span className={`${pill} bg-surface-2 text-muted`}><AlertTriangle size={14} aria-hidden="true" /> Couldn&apos;t check</span>
        : <VerdictPill correct={r.data.correct} />}
    </button>
  );
}

/** Shown until the learner has sent or said something: what the panel will do. */
export function FeedbackEmpty({ title, text }: { title: string; text: string }) {
  return (
    <div className="my-auto px-7 py-8">
      <div aria-hidden="true" className="flex flex-wrap gap-2"><VerdictPill correct /><VerdictPill correct={false} /></div>
      <h2 className="mt-5 text-balance font-display text-2xl font-extrabold leading-tight">{title}</h2>
      <p className="mt-2 leading-relaxed text-muted">{text}</p>
    </div>
  );
}

/** One card per learner message: the verdict, the better sentence, why, the translation and a button to hear it. "live" is what the microphone hears right now. */
export function FeedbackList({ msgs, reviews, speaking, lang, nativeLanguage, onSpeak, onRetry, live }: {
  msgs: Msg[]; reviews: Reviews; speaking: string | null; lang: string; nativeLanguage: string;
  onSpeak: (id: string, text: string) => void; onRetry: (i: number) => void; live?: ReactNode;
}) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: scrollMode(), block: "nearest" }); }, [reviews, live]);
  return (
    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
      {msgs.map((m, i) => {
        const r = reviews[i];
        if (m.role !== "user" || !r) return null;
        const d = r.state === "done" ? r.data : null;
        const better = d && !d.correct && d.corrected ? d.corrected : null;
        return (
          <article key={i} data-review={i} className="pop rounded-3xl rounded-tr-[0.3rem] bg-surface-2 p-4">
            {d && <VerdictPill correct={d.correct} />}
            {r.state === "loading" && <p className="flex min-h-7 items-center gap-2 text-sm text-muted"><Loader2 size={15} className="animate-spin" aria-hidden="true" /> Checking your message…</p>}
            <p lang={lang} dir="auto" className="mt-3 leading-snug text-muted">“{m.content}”</p>
            {r.state === "error" && (
              <>
                <p className="mt-2 text-sm text-danger">{r.error}</p>
                <button onClick={() => onRetry(i)} className="mt-3 min-h-10 rounded-full bg-surface-3 px-4 text-sm font-bold transition-colors hover:bg-line/20">Try again</button>
              </>
            )}
            {better && <p lang={lang} dir="auto" className="mt-3 rounded-2xl rounded-bl-[0.3rem] bg-mint px-4 py-3 font-bold leading-snug text-canvas">{better}</p>}
            {d?.explanation && <p className="mt-3 text-[0.9375rem] leading-relaxed">{d.explanation}</p>}
            {d?.translation && (
              <p className="mt-3 flex items-start gap-2 text-sm leading-snug text-muted">
                <Languages size={16} className="mt-0.5 shrink-0" role="img" aria-label={`Translation in ${nativeLanguage}`} /> {d.translation}
              </p>
            )}
            {d && <HearButton speaking={speaking === `r${i}`} onClick={() => onSpeak(`r${i}`, better ?? m.content)} label="Hear this sentence" className="mt-3 bg-surface-3 text-ink hover:bg-line/20">Listen</HearButton>}
          </article>
        );
      })}
      {live && <p lang={lang} dir="auto" className="rounded-3xl rounded-tr-[0.3rem] border-2 border-dashed border-line/25 p-4 font-semibold">{live}</p>}
      <div ref={end} />
    </div>
  );
}
