"use client";
import { Star } from "lucide-react";
import { TONE } from "@/components/marketing/tones";
import { MAIN_BTN, QUIET_BTN } from "@/components/mode/parts";
import type { PronunciationResult } from "@/lib/api";
import { PASS_SCORE, SCORE_LABEL } from "@/lib/sentence";

export const Stars = ({ n, size = 18, on = "fill-sun text-sun-deep", off = "fill-surface-3 text-surface-3" }: { n: number; size?: number; on?: string; off?: string }) => (
  <span role="img" className="inline-flex shrink-0 gap-0.5" aria-label={`${n} out of 5`}>
    {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} aria-hidden="true" className={i <= n ? on : off} />)}
  </span>
);

/** The sentence with each word coloured: green when it was heard, red and underlined when it was missed. */
export const ColoredSentence = ({ r }: { r: PronunciationResult }) => (
  <>
    {r.words.map((w, i) => (
      <span key={i} className={w.ok ? "text-mint-deep" : "text-danger underline decoration-danger/60 decoration-2 underline-offset-[0.25em]"}>
        {w.text}{r.spaced && i < r.words.length - 1 ? " " : ""}
      </span>
    ))}
  </>
);

/** The rating of one spoken sentence, with Try again and Next/Finish. "again" is left out where the microphone stays on screen. */
export function Review({ r, last, onRetry, onNext, busy }: { r: PronunciationResult; last: boolean; onRetry?: () => void; onNext: () => void; busy?: boolean }) {
  const passed = r.score >= PASS_SCORE;
  return (
    <div className="pop bubble tail-tr bg-surface-2 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2" role="status">
        <span className={`rounded-2xl rounded-bl-[0.3rem] px-4 py-2 font-display text-lg font-extrabold leading-none ${TONE[passed ? "mint" : "sun"]}`}>{SCORE_LABEL[r.score]}</span>
        <Stars n={r.score} size={24} />
      </div>
      {r.feedback && <p className="mt-4 leading-relaxed">{r.feedback}</p>}
      {r.tip && <p className="mt-2 leading-relaxed text-muted"><span className="font-bold text-ink">Tip:</span> {r.tip}</p>}
      <p className="mt-3 text-sm text-muted">We heard: “{r.heard}”</p>
      {r.source === "fallback" && <p className="mt-1 text-sm text-muted">AI feedback wasn&apos;t available, so this score is based on how closely your words matched.</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        {onRetry && <button onClick={onRetry} className={`${QUIET_BTN} flex-1 !bg-surface-3`}>Try again</button>}
        <button onClick={onNext} disabled={busy} className={`${MAIN_BTN} flex-1`}>{last ? "Finish" : "Next"}</button>
      </div>
    </div>
  );
}
