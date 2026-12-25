"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Info, Languages, MessageSquareText, MoreVertical, X, type LucideIcon } from "lucide-react";
import { ErrorText, Modal } from "@/components/Modal";
import { Bars } from "@/components/marketing/Speak";
import { ThemeMenuItem } from "@/components/theme/ThemeToggle";
import type { Msg } from "@/lib/api";
import type { ModeId } from "@/lib/modes";
import { Composer } from "./Composer";
import { FeedbackEmpty, FeedbackList, ReviewBadge, scrollMode, type Reviews } from "./Feedback";
import { toneOf } from "./ModeShell";
import { Drop, HearButton, LoadFailed, NoVoice, Preparing, ROUND_DARK, SoundButton } from "./parts";

export type Tr = { text?: string; loading?: boolean; open: boolean }; // translations, keyed by the message's index like the reviews

/** One line of the three-dots menu. */
export function MenuItem({ icon: Icon, title, sub, onClick, disabled, className = "" }: { icon: LucideIcon; title: string; sub?: string; onClick: () => void; disabled?: boolean; className?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`flex min-h-12 w-full items-center gap-3.5 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-surface-3 disabled:opacity-40 ${className}`}>
      <Icon size={21} aria-hidden="true" className="shrink-0" />
      <span><span className="block font-semibold leading-snug">{title}</span>{sub && <span className="block text-sm leading-snug text-muted">{sub}</span>}</span>
    </button>
  );
}

const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

/**
 * The conversation screen of Chat, Debates, Characters and Roleplays: the messages, the text box and a panel that reviews what the learner wrote.
 * It only draws. Each page keeps its own requests, saving and audio.
 */
export function TalkScreen({ mode, title, name, avatar, onClose, sound, onSound, menu, info, loading, loadError, onReload, msgs, reviews, tr, speaking, lang, language, nativeLanguage, noVoice,
  onSpeak, onTranslate, onRetryReview, busy, error, text, onText, onSend, listening, onListen, suggestions = [] }: {
  mode: ModeId; title: string; name: string; avatar: ReactNode; onClose: () => void; sound: boolean; onSound: () => void; menu: ReactNode; info?: { label: string; body: ReactNode };
  loading: string | null; loadError: string | null; onReload: () => void;
  msgs: Msg[]; reviews: Reviews; tr: Record<number, Tr>; speaking: string | null; lang: string; language: string; nativeLanguage: string; noVoice: boolean;
  onSpeak: (id: string, text: string) => void; onTranslate: (i: number) => void; onRetryReview: (i: number) => void;
  busy: boolean; error: string | null; text: string; onText: (t: string) => void; onSend: (t: string) => void; listening: boolean; onListen: () => void; suggestions?: string[];
}) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const aside = useRef<HTMLElement>(null);
  const settled = useRef(false);

  // A conversation opens at its newest message; after that new messages glide in.
  useLayoutEffect(() => {
    if (msgs.length === 0) { settled.current = false; return; }
    end.current?.scrollIntoView({ behavior: settled.current ? scrollMode() : "instant", block: "end" });
    settled.current = true;
  }, [msgs, busy, suggestions.length]);
  useEffect(() => { if (error) end.current?.scrollIntoView({ block: "end" }); }, [error]);

  const openFeedback = (i: number) => {
    if (isDesktop()) aside.current?.querySelector(`[data-review="${i}"]`)?.scrollIntoView({ behavior: scrollMode(), block: "nearest" });
    else setFeedbackOpen(true);
  };
  const feedback = msgs.some((m) => m.role === "user")
    ? <FeedbackList msgs={msgs} reviews={reviews} speaking={speaking} lang={lang} nativeLanguage={nativeLanguage} onSpeak={onSpeak} onRetry={onRetryReview} />
    : <FeedbackEmpty title="Get feedback on every message" text="Write or say something. The AI checks it, shows a better version and explains why." />;

  return (
    <div className="mx-auto flex h-dvh max-w-[1400px] gap-4 bg-canvas p-2 text-ink sm:p-4">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className={`bubble tail-bl flex shrink-0 items-center gap-2 p-2.5 sm:gap-3 sm:p-3.5 ${toneOf(mode)}`}>
          <button onClick={onClose} aria-label="Close" className={ROUND_DARK}><X size={20} aria-hidden="true" /></button>
          <span aria-hidden="true" className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-full bg-canvas text-ink sm:h-14 sm:w-14">{avatar}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-extrabold leading-tight sm:text-2xl">{name}</p>
            <h1 className="truncate text-sm font-semibold">{title}</h1>
          </div>
          {info && <button onClick={() => setInfoOpen(true)} aria-label={info.label} className={`${ROUND_DARK} max-sm:hidden`}><Info size={20} aria-hidden="true" /></button>}
          <SoundButton dark on={sound} onToggle={onSound} />
          <Drop dark label="More options" icon={<MoreVertical size={20} aria-hidden="true" />}>
            {info && <MenuItem className="sm:hidden" icon={Info} title={info.label} onClick={() => setInfoOpen(true)} />}
            <MenuItem className="lg:hidden" icon={MessageSquareText} title="Message feedback" onClick={() => setFeedbackOpen(true)} />
            {menu}
            <ThemeMenuItem />
          </Drop>
        </header>

        <div role="log" aria-label="Conversation" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 py-5 sm:px-4">
          {loadError ? <LoadFailed text={loadError} onRetry={onReload} onBack={onClose} /> : loading ? <Preparing text={loading} /> : msgs.map((m, i) => m.role === "assistant" ? (
            <div key={i} className="max-w-[88%] sm:max-w-[75%]">
              <div className="pop bubble tail-tl w-fit bg-surface-2 px-5 py-4 text-base leading-relaxed sm:text-[1.0625rem]">
                <p lang={lang} dir="auto" className="whitespace-pre-wrap font-medium">{m.content}</p>
                {tr[i]?.open && <p className="mt-3 border-t border-line/15 pt-3 text-[0.9375rem] text-muted">{tr[i].loading ? "Translating…" : tr[i].text}</p>}
              </div>
              <div className="mt-1.5 flex gap-1.5">
                <HearButton speaking={speaking === `m${i}`} onClick={() => onSpeak(`m${i}`, m.content)} label="Replay this message" className="!min-h-10 bg-surface text-ink hover:bg-surface-3" />
                <button onClick={() => onTranslate(i)} aria-label="Translate this message" aria-expanded={!!tr[i]?.open}
                  className={`lift inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-bold ${tr[i]?.open ? toneOf(mode) : "bg-surface text-ink hover:bg-surface-3"}`}>
                  <Languages size={17} aria-hidden="true" /> Translate
                </button>
              </div>
            </div>
          ) : (
            <div key={i} className="flex max-w-[88%] flex-col items-end gap-1 self-end sm:max-w-[75%]">
              <p lang={lang} dir="auto" className={`pop bubble tail-br whitespace-pre-wrap px-5 py-4 text-base font-medium leading-relaxed sm:text-[1.0625rem] ${toneOf(mode)}`}>{m.content}</p>
              <ReviewBadge r={reviews[i]} onOpen={() => openFeedback(i)} />
            </div>
          ))}
          {busy && <p role="status" className="speaking pop bubble tail-tl flex w-fit items-center gap-3 bg-surface-2 px-5 py-4 font-medium text-muted"><Bars /> {name} is typing…</p>}
          {suggestions.length > 0 && (
            <div className="flex flex-col items-end gap-2 pt-2" role="group" aria-label="Suggested replies">
              {suggestions.map((s, i) => (
                <button key={s} onClick={() => onSend(s)} lang={lang} dir="auto" style={{ "--i": i } as React.CSSProperties}
                  className="pop min-h-12 max-w-[88%] rounded-3xl rounded-br-[0.3rem] border-2 border-line/30 px-5 py-2 text-left font-bold transition-colors hover:border-ink hover:bg-ink hover:text-canvas">{s}</button>
              ))}
            </div>
          )}
          <div ref={end} />
        </div>

        <footer className="shrink-0 px-1 sm:px-4">
          {noVoice && <NoVoice language={language} />}
          {error && <div className="mb-3 [&>p]:mt-0"><ErrorText text={error} /></div>}
          <Composer value={text} onChange={onText} onSend={() => onSend(text)} label="Your message" placeholder={`Write in ${language}`} lang={lang} disabled={!!loading || !!loadError} busy={busy} listening={listening} onMic={onListen} />
          <p className="pb-1 pt-2 text-center text-xs text-muted">You&apos;re talking to AI. Check important info.</p>
        </footer>
      </section>

      {/* what the AI thinks of the learner's messages (a pop-up below lg) */}
      <aside ref={aside} aria-label="Message feedback" className="bubble tail-tr hidden min-h-0 w-[22rem] shrink-0 flex-col overflow-hidden bg-surface lg:flex xl:w-[25rem]">{feedback}</aside>

      {infoOpen && info && <Modal label={info.label} onClose={() => setInfoOpen(false)}>{info.body}</Modal>}
      {feedbackOpen && (
        <Modal label="Message feedback" onClose={() => setFeedbackOpen(false)} wide>
          <h2 className="pr-10 text-2xl font-extrabold">Message feedback</h2>
          <div className="-mx-3 mt-2 flex max-h-[65vh] flex-col">{feedback}</div>
        </Modal>
      )}
    </div>
  );
}
