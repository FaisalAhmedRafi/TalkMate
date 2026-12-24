"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { SPEECH_LANG } from "@/lib/modes";
import { cancelSpeech, hasVoiceFor, speak } from "@/lib/speech";

type State = "idle" | "speaking" | "none"; // none: this browser has no voice for the language

function useSay(text: string, language: string) {
  const [state, setState] = useState<State>("idle");
  const run = useRef(0); // a cancelled reading reports its end late; only the newest one may reset the state
  useEffect(() => () => { run.current = -1; cancelSpeech(); }, []);
  const say = () => {
    const lang = SPEECH_LANG[language];
    if (!hasVoiceFor(lang)) return setState("none");
    const id = ++run.current;
    setState("speaking");
    speak(text, lang, 0.85, () => { if (run.current === id) setState("idle"); });
  };
  return { state, say };
}

const BARS = [0.4, 0.8, 0.55, 1, 0.45];

export function Bars() {
  return <span className="eq" aria-hidden="true">{BARS.map((h, i) => <i key={i} style={{ "--h": h, "--n": i } as React.CSSProperties} />)}</span>;
}

/** A coloured speech bubble that reads its greeting aloud. */
export function SpeakTile({ text, code, language, className = "", textClass = "" }: { text: string; code: string; language: string; className?: string; textClass?: string }) {
  const { state, say } = useSay(text, language);
  return (
    <button type="button" onClick={say} className={`lift bubble flex flex-col items-start justify-between gap-3 p-4 text-left sm:p-5 ${state === "speaking" ? "speaking" : ""} ${className}`}>
      <span lang={code} dir="auto" className={`text-left font-display font-extrabold leading-tight tracking-tight ${textClass}`}>{text}</span>
      <span className="flex w-full items-end justify-between gap-2 text-sm font-semibold">
        <span role="status">{state === "none" ? `No ${language} voice in this browser` : language}</span>
        {state === "none" ? <VolumeX size={18} aria-hidden="true" className="shrink-0" /> : <Bars />}
      </span>
      <span className="sr-only">Hear it spoken</span>
    </button>
  );
}

/** Round "hear this" button for a phrase. */
export function SpeakButton({ text, language, className = "" }: { text: string; language: string; className?: string }) {
  const { state, say } = useSay(text, language);
  return (
    <span className="flex shrink-0 flex-col items-end gap-1">
      <button type="button" onClick={say} aria-label={`Hear “${text}”`} className={`lift grid h-11 w-11 place-items-center rounded-full ${state === "speaking" ? "speaking" : ""} ${className}`}>
        {state === "speaking" ? <Bars /> : state === "none" ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
      </button>
      <span role="status" className="max-w-24 text-right text-xs opacity-80 empty:hidden">{state === "none" ? `No ${language} voice in this browser` : ""}</span>
    </span>
  );
}
