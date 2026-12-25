"use client";
import { ArrowUp, Loader2 } from "lucide-react";
import { MicButton } from "./parts";

/** The text box with Send inside and the microphone beside it. While there is text the microphone makes room for Send, unless "micAlways" (dictation is added to the text). */
export function Composer({ value, onChange, onSend, label, placeholder, lang, disabled, busy, listening, onMic, canListen = true, micAlways, maxLength }: {
  value: string; onChange: (v: string) => void; onSend: () => void; label: string; placeholder: string; lang: string; disabled?: boolean; busy: boolean;
  listening: boolean; onMic: () => void; canListen?: boolean; micAlways?: boolean; maxLength?: number;
}) {
  const typed = value.trim().length > 0;
  const send = micAlways || (typed && !listening);
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <div className="flex h-14 min-w-0 flex-1 items-center rounded-full bg-surface-2 pl-6 pr-1.5 outline outline-2 outline-transparent transition-[outline-color] focus-within:outline-brand-400">
        <input value={value} onChange={(e) => onChange(e.target.value)} readOnly={listening} disabled={disabled} maxLength={maxLength} lang={lang} dir="auto" aria-label={label}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) onSend(); }} // Enter also confirms a word while typing Chinese, Japanese or Korean
          placeholder={listening ? "Listening… tap the square to stop" : placeholder}
          className="h-full min-w-0 flex-1 bg-transparent text-base !outline-none placeholder:text-muted disabled:opacity-50" />
        {send && (
          <button type="button" onClick={onSend} disabled={busy || disabled || !typed} aria-label="Send"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sun text-night transition-colors hover:bg-ink hover:text-canvas disabled:bg-surface-3 disabled:text-muted">
            {busy ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : <ArrowUp size={22} strokeWidth={2.5} aria-hidden="true" />}
          </button>
        )}
      </div>
      {(micAlways ? canListen : !send) && <MicButton big={false} state={listening ? "listening" : "idle"} disabled={(busy || disabled) && !listening} label={listening ? "Stop recording" : "Speak"} onClick={onMic} />}
    </div>
  );
}
