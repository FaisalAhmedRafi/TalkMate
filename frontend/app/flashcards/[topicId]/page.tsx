"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Flag, RotateCcw } from "lucide-react";
import { TONE } from "@/components/marketing/tones";
import { Cover, toneOf } from "@/components/mode/ModeShell";
import { Stage } from "@/components/mode/Stage";
import { HearButton, LoadFailed, MAIN_BTN, NoVoice, PhotoCredit, Preparing, QUIET_BTN, VoiceControls } from "@/components/mode/parts";
import { useFlashcards } from "@/components/flashcards/FlashcardsProvider";
import { api, type FlashCard, type FlashDeck, type FlashStatus } from "@/lib/api";
import { useTopicId } from "@/lib/flashcards";
import { SPEECH_LANG } from "@/lib/modes";
import { loadPrefs, savePrefs, type SentencePrefs } from "@/lib/sentence";
import { cancelSpeech, hasVoiceFor, speak } from "@/lib/speech";

const keyOf = (c: FlashCard) => `${c.topicId}:${c.index}`;
// A topic deck starts with the cards not known yet (all of them when everything is known); the Daily review is every card it holds.
const buildQueue = (d: FlashDeck, review: boolean) => {
  if (review) return d.cards;
  const todo = d.cards.filter((c) => c.status !== "known");
  return todo.length ? todo : d.cards;
};

// One flashcard deck, full screen: a photo, the word, its sound and an example sentence, then "Learning" or "I know it".
export default function FlashcardDeckPage() {
  const topicId = useTopicId();
  const router = useRouter();
  const { progress } = useFlashcards();
  const review = topicId === "review";
  const learner = { targetLanguage: progress.language, nativeLanguage: progress.nativeLanguage, level: progress.level };
  const lang = SPEECH_LANG[progress.language] ?? "en-US";

  const [deck, setDeck] = useState<FlashDeck | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [queue, setQueue] = useState<FlashCard[]>([]);
  const [pos, setPos] = useState(0);
  const [session, setSession] = useState<Record<string, FlashStatus>>({}); // what the learner chose in this run
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [prefs, setPrefs] = useState<SentencePrefs>({ autoplay: true, slow: false, showTranslation: true });
  const startedFor = useRef<string | null>(null);
  const rewarded = useRef(false); // +10 XP once per visit, not for every extra practice round

  const n = queue.length;
  const card: FlashCard | undefined = queue[pos];
  const updatePrefs = (patch: Partial<SentencePrefs>) => setPrefs((p) => { const x = { ...p, ...patch }; savePrefs(x); return x; });
  const stopVoice = useCallback(() => { cancelSpeech(); setSpeaking(false); }, []);

  const load = useCallback(async (restart: boolean) => {
    setLoadError(null); setDeck(null); setQueue([]); setPos(0); setSession({}); setFlags({}); setSummary(false); rewarded.current = false;
    try {
      const d = review ? await api.flashcards.review() : await api.flashcards.deck(topicId, { ...learner, restart });
      setDeck(d);
      setQueue(buildQueue(d, review));
      setFlags(Object.fromEntries(d.cards.map((c) => [keyOf(c), c.flagged])));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't open the flashcards");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicId, review, progress.language, progress.nativeLanguage, progress.level]);

  useEffect(() => {
    if (startedFor.current === topicId) return;
    const first = startedFor.current === null;
    startedFor.current = topicId;
    if (first) setPrefs(loadPrefs());
    load(false);
  }, [topicId, load]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const check = () => setNoVoice(!hasVoiceFor(lang));
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, [lang]);

  const say = useCallback((text: string) => {
    if (!text) return;
    setSpeaking(true);
    speak(text, lang, prefs.slow ? 0.6 : 0.95, () => setSpeaking(false));
  }, [lang, prefs.slow]);
  const sayRef = useRef(say);
  sayRef.current = say;

  // read each new word aloud
  useEffect(() => {
    setImgFailed(false);
    if (!card || summary || !prefs.autoplay) return;
    const t = setTimeout(() => sayRef.current(card.term), 350);
    return () => { clearTimeout(t); stopVoice(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.topicId, card?.index, summary, prefs.autoplay]);

  useEffect(() => () => stopVoice(), [stopVoice]);

  const finish = (sess: Record<string, FlashStatus>) => {
    stopVoice();
    setSummary(true);
    if (rewarded.current) return;
    rewarded.current = true;
    const known = queue.filter((c) => sess[keyOf(c)] === "known").length;
    api.flashcards.complete({ topicId, known, total: queue.length }).catch(() => {}); // the XP is a bonus; never block the summary on it
  };

  // "Learning" or "I know it": saved at once, then on to the next card
  const answer = (status: "learning" | "known") => {
    if (!card) return;
    const next = { ...session, [keyOf(card)]: status };
    setSession(next);
    api.flashcards.mark({ topicId: card.topicId, language: progress.language, index: card.index, status }).catch(() => {}); // best effort
    if (status === "known") setFlags((f) => ({ ...f, [keyOf(card)]: false })); // the server clears the flag too
    stopVoice();
    if (pos < n - 1) setPos(pos + 1);
    else finish(next);
  };
  const answerRef = useRef(answer);
  answerRef.current = answer;

  useEffect(() => {
    if (!card || summary) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") answerRef.current("learning");
      else if (e.key === "ArrowRight") answerRef.current("known");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, summary]);

  const toggleFlag = () => {
    if (!card) return;
    const k = keyOf(card);
    const value = !flags[k];
    setFlags((f) => ({ ...f, [k]: value }));
    api.flashcards.mark({ topicId: card.topicId, language: progress.language, index: card.index, flagged: value }).catch(() => setFlags((f) => ({ ...f, [k]: !value })));
  };

  const practiseLearning = () => {
    const again = queue.filter((c) => session[keyOf(c)] === "learning");
    setQueue(again); setPos(0); setSession({}); setSummary(false);
  };
  const newWords = () => {
    if (window.confirm("Replace this deck with 15 new words? Your marks for this topic will be reset.")) load(true);
  };
  const close = () => { stopVoice(); router.push("/flashcards"); };

  const knownNow = queue.filter((c) => session[keyOf(c)] === "known").length;
  const learningNow = queue.filter((c) => session[keyOf(c)] === "learning");

const answerBtn = "lift flex min-h-16 flex-1 items-center justify-center gap-2.5 rounded-3xl px-4 font-display text-lg font-extrabold hover:bg-ink hover:text-canvas";

  return (
    <Stage mode="flashcards" title={deck?.title ?? "Flashcards"} onClose={close} at={card && !summary ? pos + 1 : undefined} of={n}
      controls={<VoiceControls prefs={prefs} onPrefs={updatePrefs} onStop={stopVoice} />}>
      {loadError ? <LoadFailed text={loadError} onRetry={() => load(false)} onBack={close} />
        : !deck ? <Preparing text={review ? "Gathering your cards…" : "Getting your flashcards ready…"} />
        : n === 0 ? (
          <div className="pop bubble tail-bl m-auto max-w-md bg-surface p-8 sm:p-10">
            <h2 className="font-display text-3xl font-extrabold">Nothing to review yet</h2>
            <p className="mt-3 leading-relaxed text-muted">Cards you mark “Learning” or flag in a topic will show up here.</p>
            <button onClick={close} className={`${MAIN_BTN} mt-6`}>Back to flashcards</button>
          </div>
        ) : summary ? (
          <div className="my-auto py-4">
            <div className={`pop bubble tail-bl p-7 sm:p-10 ${TONE[learningNow.length === 0 ? "mint" : "sun"]}`}>
              <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-5xl">{learningNow.length === 0 ? "All done!" : "Nice work!"}</h2>
              <p className="mt-3 text-xl font-semibold">You know {knownNow} of {n} {n === 1 ? "card" : "cards"}.</p>
            </div>
            {learningNow.length > 0 && (
              <ul className="mt-3 space-y-2">
                {learningNow.map((c) => (
                  <li key={keyOf(c)} className="flex items-center justify-between gap-4 rounded-2xl bg-surface px-5 py-4">
                    <span lang={lang} className="font-bold">{c.term}</span>
                    <span className="text-right text-muted">{c.translation}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 flex flex-wrap gap-3 [&>*]:flex-1">
              {learningNow.length > 0 && <button onClick={practiseLearning} className={`${MAIN_BTN} !flex-[1_1_100%]`}>Practise the {learningNow.length} learning card{learningNow.length > 1 ? "s" : ""}</button>}
              {!review && <button onClick={newWords} className={QUIET_BTN}>New words</button>}
              <button onClick={close} className={QUIET_BTN}>Back to flashcards</button>
            </div>
          </div>
        ) : card && (
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
            <div className="relative my-auto">
              {pos < n - 1 && <span aria-hidden="true" className="absolute inset-x-5 -bottom-2.5 top-10 rounded-3xl bg-surface-3" />}
              <article key={keyOf(card)} className="pop bubble tail-bl relative overflow-hidden bg-surface">
                <div className="relative aspect-[16/10] bg-surface-2">
                  <Cover src={imgFailed ? null : card.image?.url} seed={deck.topicId} title={deck.title} mode="flashcards" eager size={72} />
                  <button onClick={toggleFlag} aria-pressed={!!flags[keyOf(card)]} aria-label={flags[keyOf(card)] ? "Remove flag" : "Flag this card for the Daily review"}
                    className={`absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full transition-colors ${flags[keyOf(card)] ? "bg-sun text-night" : "bg-canvas text-ink hover:bg-ink hover:text-canvas"}`}>
                    <Flag size={19} aria-hidden="true" className={flags[keyOf(card)] ? "fill-current" : ""} />
                  </button>
                  <h2 lang={lang} dir="auto" className={`bubble tail-bl absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] px-5 py-3 font-display font-extrabold leading-tight ${card.term.length > 14 ? "text-2xl" : "text-3xl sm:text-4xl"} ${toneOf("flashcards")}`}>{card.term}</h2>
                </div>
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-lg font-semibold">{prefs.showTranslation ? card.translation : ""}</p>
                    <HearButton speaking={speaking} onClick={() => say(card.term)} label="Play the word">Hear it</HearButton>
                  </div>
                  {card.example && (
                    <button onClick={() => say(card.example)} aria-label="Play the example sentence" className="mt-4 block w-full rounded-2xl rounded-tl-[0.3rem] bg-surface-2 px-4 py-3 text-left transition-colors hover:bg-surface-3">
                      <span lang={lang} dir="auto" className="block font-semibold leading-snug">{card.example}</span>
                      {prefs.showTranslation && card.exampleTranslation && <span className="mt-1 block text-sm text-muted">{card.exampleTranslation}</span>}
                    </button>
                  )}
                </div>
              </article>
            </div>
            {card.image && !imgFailed && <div className="pt-3"><PhotoCredit image={card.image} /></div>}
            {noVoice && <div className="mt-4"><NoVoice language={progress.language} /></div>}

            <div className="mt-6 flex gap-3">
              <button onClick={() => answer("learning")} className={`${answerBtn} bg-surface-3`}><RotateCcw size={20} aria-hidden="true" /> Learning</button>
              <button onClick={() => answer("known")} className={`${answerBtn} ${TONE.mint}`}><Check size={22} strokeWidth={3} aria-hidden="true" /> I know it</button>
            </div>
          </div>
        )}
    </Stage>
  );
}
