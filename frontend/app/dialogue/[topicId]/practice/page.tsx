"use client";
import { IconTile } from "@/components/ui/Glyph";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerUpRight, MessageSquareText } from "lucide-react";
import { ErrorText, Modal } from "@/components/Modal";
import { ColoredSentence, Review } from "@/components/PronunciationReview";
import { toneOf } from "@/components/mode/ModeShell";
import { LessonResult, Stage } from "@/components/mode/Stage";
import { HearButton, LoadFailed, MAIN_BTN, MicButton, NoListening, NoVoice, Preparing, QUIET_BTN, VoiceControls } from "@/components/mode/parts";
import { useDialogue } from "@/components/dialogue/DialogueProvider";
import { api, type DialogueSession, type PronunciationResult } from "@/lib/api";
import { dialogueKey, useDialogueId } from "@/lib/dialogue";
import { PASS_SCORE, SCORE_LABEL, loadPrefs, savePrefs, type SentencePrefs } from "@/lib/sentence";
import { SPEECH_LANG } from "@/lib/modes";
import { usePronunciation } from "@/lib/usePronunciation";
import { cancelSpeech, hasVoiceFor, speak } from "@/lib/speech";

type Res = PronunciationResult | "skipped" | null; // null = not spoken yet
type Saved = { average: number; passed: boolean } | null;

const roundBtn = "grid h-14 w-14 place-items-center rounded-full bg-surface-2 text-ink transition-colors hover:bg-surface-3 disabled:opacity-40";
const lineSize = (text: string) => (text.length > 70 ? "text-lg sm:text-xl" : "text-xl sm:text-2xl");

// Step 3: the practice screen. The partner speaks, the learner reads their answer out loud and gets a rating.
export default function DialoguePracticePage() {
  const topicId = useDialogueId();
  const router = useRouter();
  const { progress } = useDialogue();
  const learner = { targetLanguage: progress.language, nativeLanguage: progress.nativeLanguage, level: progress.level };
  const lang = SPEECH_LANG[progress.language] ?? "en-US";
  const key = dialogueKey(topicId, progress.language, progress.level, progress.nativeLanguage);

  const [session, setSession] = useState<DialogueSession | null>(null);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<Res[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState<"partner" | "you" | null>(null);
  const [noVoice, setNoVoice] = useState(false);
  const [prefs, setPrefs] = useState<SentencePrefs>({ autoplay: true, slow: false, showTranslation: true });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [summary, setSummary] = useState(false);
  const [saved, setSaved] = useState<Saved>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const started = useRef(false);

  const updatePrefs = (patch: Partial<SentencePrefs>) => setPrefs((p) => { const n = { ...p, ...patch }; savePrefs(n); return n; });

  // the rating lands on the turn that was being spoken (idx is read through a ref, as the hook calls this later)
  const idxRef = useRef(idx);
  idxRef.current = idx;
  const { mic, live, error, setError, canListen, start: startMic, stop: stopMic } = usePronunciation({
    lang, learner,
    onResult: (r) => setResults((prev) => prev.map((x, k) => (k === idxRef.current ? r : x))),
  });

  // ---- load: restore an unfinished dialogue, otherwise ask for the script ----
  const load = useCallback(async (fresh = false) => {
    setLoadError(null); setSession(null); setIdx(0); setResults([]); setSummary(false); setSaved(null);
    setSaveError(null); setError(null);
    if (!topicId) { setLoadError("Couldn't tell which dialogue to practise. Go back and pick one."); return; }
    try {
      const s = await api.dialogue.session(topicId, { ...learner, fresh });
      setSession(s); setResults(s.turns.map(() => null));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't create the dialogue");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicId, progress.language, progress.level, progress.nativeLanguage]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setPrefs(loadPrefs());
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.session?.turns?.length && Array.isArray(s.results)) {
          setSession(s.session); setResults(s.results); setIdx(Math.min(s.idx ?? 0, s.session.turns.length - 1));
          return;
        }
      }
    } catch {}
    load();
  }, [key, load]);

  // keep the dialogue across refreshes until it is finished
  useEffect(() => {
    if (session && !summary) {
      try { sessionStorage.setItem(key, JSON.stringify({ session, idx, results })); } catch {}
    }
  }, [session, idx, results, summary, key]);

  // warn when the browser has no voice for this language
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const check = () => setNoVoice(!hasVoiceFor(lang));
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, [lang]);

  const turn = session?.turns[idx];
  const result = results[idx];
  const scored = result && result !== "skipped" ? result : null;
  const passed = !!scored && scored.score >= PASS_SCORE;
  const last = !!session && idx === session.turns.length - 1;

  // ---- listening ----
  const play = useCallback((who: "partner" | "you") => {
    if (!turn) return;
    setSpeaking(who);
    speak(who === "partner" ? turn.partner : turn.you, lang, prefs.slow ? 0.6 : 0.95, () => setSpeaking(null));
  }, [turn, lang, prefs.slow]);
  const playRef = useRef(play);
  playRef.current = play;

  // the partner speaks each new turn by itself
  useEffect(() => {
    if (!session || summary || !prefs.autoplay) return;
    const t = setTimeout(() => playRef.current("partner"), 450);
    return () => { clearTimeout(t); cancelSpeech(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, idx, summary, prefs.autoplay]);

  useEffect(() => () => cancelSpeech(), []);

  const onMic = () => {
    if (!turn) return;
    if (mic === "listening") return stopMic();
    if (mic !== "idle") return;
    cancelSpeech(); setSpeaking(null);
    startMic(turn.you);
  };

  // ---- moving on ----
  const finish = async (final: Res[]) => {
    const scores = final.filter((r): r is PronunciationResult => !!r && r !== "skipped").map((r) => r.score);
    setSummary(true); cancelSpeech();
    try { sessionStorage.removeItem(key); } catch {}
    if (scores.length === 0) return setSaved({ average: 0, passed: false }); // everything skipped: nothing to save
    try {
      const r = await api.dialogue.complete({ topicId, scores });
      setSaved({ average: r.average, passed: r.passed });
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Couldn't save your result");
    }
  };
  const advance = (next: Res[]) => {
    cancelSpeech(); setSpeaking(null); setError(null);
    if (session && idx < session.turns.length - 1) setIdx(idx + 1);
    else finish(next);
  };
  const skip = () => { const next = results.map((r, k) => (k === idx ? ("skipped" as const) : r)); setResults(next); advance(next); };
  const close = () => { cancelSpeech(); router.push(`/dialogue/${topicId}`); };

  const busy = mic !== "idle";
  const done = results.filter((r) => r && r !== "skipped").length;
  const label = mic === "listening" ? (live || "Listening… tap to stop")
    : mic === "evaluating" ? "Checking your pronunciation…"
    : !scored ? "Read it out loud"
    : passed ? SCORE_LABEL[scored.score] + "!" : "Try again, read it out loud";

return (
    <>
      <Stage mode="dialogue" title={session?.title ?? "Dialogue Mode"} onClose={close} at={session && !summary ? idx + 1 : undefined} of={session?.turns.length}
        controls={<VoiceControls prefs={prefs} onPrefs={updatePrefs} onStop={cancelSpeech} />}>
        {loadError ? <LoadFailed text={loadError} onRetry={() => load()} onBack={close} />
          : !session ? <Preparing text="Writing your dialogue…" />
          : summary ? (
            <LessonResult empty={done === 0 ? { title: "Nothing practised", text: "You skipped every line, so nothing was saved." } : null}
              saved={saved} saveError={saveError} passedTitle="Dialogue completed!" need={`You need an average of ${PASS_SCORE}.0 to complete this dialogue.`} lang={lang}
              lines={session.turns.map((t, i) => { const r = results[i]; return { text: t.you, score: r && r !== "skipped" ? r.score : null }; })}>
              <button onClick={() => { started.current = true; load(); }} className={QUIET_BTN}>Practise again</button>
              <button onClick={() => { started.current = true; load(true); }} className={QUIET_BTN}>New dialogue</button>
              <button onClick={() => router.push("/dialogue")} className={MAIN_BTN}>Back to dialogues</button>
            </LessonResult>
          ) : (
            <>
              {/* the other speaker */}
              <div className="flex items-center gap-3">
                <IconTile seed={session.partner.role} title={session.partner.role} mode="dialogue" size={48} rounded="rounded-full" />
                <p className="font-bold">{session.partner.role}</p>
              </div>
              <section key={`p${idx}`} className="pop bubble tail-tl mr-6 mt-2 bg-surface-2 p-5 sm:mr-20 sm:p-7">
                <p lang={lang} dir="auto" className={`font-display font-extrabold leading-snug ${lineSize(turn!.partner)}`}>{turn!.partner}</p>
                {prefs.showTranslation && <p className="mt-2 text-muted">{turn!.partnerTranslation}</p>}
                <HearButton speaking={speaking === "partner"} onClick={() => play("partner")} label="Replay what they said" className="mt-4 bg-surface-3 text-ink hover:bg-line/20" />
              </section>

              {/* the learner's line: in the mode's colour until it is spoken, then dark with green and red words */}
              <section key={`y${idx}`} style={{ "--i": 3 } as React.CSSProperties} className={`pop bubble tail-br ml-6 mt-3 p-5 sm:ml-20 sm:p-7 ${scored ? "bg-surface" : toneOf("dialogue")}`}>
                <p className="font-semibold">Your line</p>
                <p lang={lang} dir="auto" className={`mt-1 font-display font-extrabold leading-snug ${lineSize(turn!.you)}`}>{scored ? <ColoredSentence r={scored} /> : turn!.you}</p>
                {prefs.showTranslation && <p className={`mt-2 ${scored ? "text-muted" : "font-medium"}`}>{turn!.youTranslation}</p>}
                <HearButton speaking={speaking === "you"} onClick={() => play("you")} label="Hear how to say it" className={`mt-4 ${scored ? "bg-surface-3 text-ink hover:bg-line/20" : "bg-canvas text-ink hover:bg-ink hover:text-canvas"}`}>Hear it</HearButton>
              </section>

              {scored ? <div className="mt-3"><Review r={scored} last={last} onNext={() => advance(results)} busy={busy} /></div>
                : result && <button onClick={() => advance(results)} className={`${MAIN_BTN} mt-3`}>{last ? "Finish" : "Next"}</button>}

              <div className="mt-auto pt-6">
                {noVoice && <NoVoice language={progress.language} />}
                {!canListen && <NoListening />}
                <ErrorText text={error} />
                <p className="mb-4 min-h-6 text-center font-semibold" aria-live="polite">{label}</p>
                <div className="flex items-center justify-center gap-6">
                  <button onClick={skip} disabled={busy || !!result} aria-label="Skip this line" className={`${roundBtn} ${result ? "invisible" : ""}`}><CornerUpRight size={21} aria-hidden="true" /></button>
                  <MicButton state={mic} disabled={mic === "evaluating" || !canListen} label={mic === "listening" ? "Stop recording" : scored ? "Try again" : "Start speaking"} onClick={onMic} />
                  <button onClick={() => setHistoryOpen(true)} aria-label="Show the conversation so far" className={roundBtn}><MessageSquareText size={21} aria-hidden="true" /></button>
                </div>
              </div>
            </>
          )}
      </Stage>

      {historyOpen && session && (
        <Modal label="Conversation so far" onClose={() => setHistoryOpen(false)} wide>
          <h2 className="pr-10 text-2xl font-extrabold">{session.title}</h2>
          <ul className="mt-5 space-y-3">
            {session.turns.slice(0, idx + 1).flatMap((t, i) => [
              <li key={`p${i}`} className="bubble tail-tl mr-8 bg-surface-2 px-5 py-4">
                <p className="text-sm font-semibold text-muted">{session.partner.role}</p>
                <p lang={lang} dir="auto" className="mt-0.5 font-medium">{t.partner}</p>
                {prefs.showTranslation && <p className="mt-1 text-sm text-muted">{t.partnerTranslation}</p>}
              </li>,
              ...(i < idx || result ? [
                <li key={`y${i}`} className={`bubble tail-br ml-8 px-5 py-4 ${toneOf("dialogue")}`}>
                  <p className="text-sm font-semibold">You</p>
                  <p lang={lang} dir="auto" className="mt-0.5 font-medium">{t.you}</p>
                  {prefs.showTranslation && <p className="mt-1 text-sm">{t.youTranslation}</p>}
                </li>,
              ] : []),
            ])}
          </ul>
        </Modal>
      )}
    </>
  );
}
