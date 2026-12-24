"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/Modal";
import { Cover, toneOf } from "@/components/mode/ModeShell";
import { MicDock, SayCard } from "@/components/mode/Say";
import { LessonResult, Stage } from "@/components/mode/Stage";
import { DARK_BTN, HearButton, LoadFailed, MAIN_BTN, NoVoice, PhotoCredit, Preparing, QUIET_BTN, VoiceControls } from "@/components/mode/parts";
import { useWord } from "@/components/word/WordProvider";
import { Review } from "@/components/PronunciationReview";
import { api, type PronunciationResult, type WordLesson } from "@/lib/api";
import { PASS_SCORE, loadPrefs, savePrefs, type SentencePrefs } from "@/lib/sentence";
import { SPEECH_LANG } from "@/lib/modes";
import { cancelSpeech, hasVoiceFor, speak } from "@/lib/speech";
import { usePronunciation } from "@/lib/usePronunciation";
import { nextWordId, useWordId } from "@/lib/word";

type Saved = { average: number; passed: boolean } | null;
const padScores = (s: (number | null)[], n: number) => Array.from({ length: n }, (_, i) => s[i] ?? null);

// One word lesson: the word card with its photo, then sentences made from the word to read aloud.
export default function WordLessonPage() {
  const wordId = useWordId();
  const router = useRouter();
  const { progress, units, reloadUnits } = useWord();
  const learner = { targetLanguage: progress.language, nativeLanguage: progress.nativeLanguage, level: progress.level };
  const lang = SPEECH_LANG[progress.language] ?? "en-US";

  const [lesson, setLesson] = useState<WordLesson | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState(0); // 0 = the word card, 1..n = a sentence
  const [scores, setScores] = useState<(number | null)[]>([]);
  const [result, setResult] = useState<PronunciationResult | null>(null); // the rating for the sentence on screen
  const [explain, setExplain] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [prefs, setPrefs] = useState<SentencePrefs>({ autoplay: true, slow: false, showTranslation: true });
  const [summary, setSummary] = useState(false);
  const [saved, setSaved] = useState<Saved>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const startedFor = useRef<string | null>(null); // the word that is already loaded or loading
  const lastRestart = useRef(false); // so "Try again" repeats what was asked: resume, or start over

  const n = lesson?.sentences.length ?? 3;
  const sentence = step >= 1 ? lesson?.sentences[step - 1] : undefined;
  const updatePrefs = (patch: Partial<SentencePrefs>) => setPrefs((p) => { const x = { ...p, ...patch }; savePrefs(x); return x; });

  // ---- saving where the learner is, so "Continue the exercise" can pick up from here ----
  const persist = useCallback((s: number, sc: (number | null)[]) => {
    api.word.save({ wordId, language: progress.language, step: s, scores: sc }).catch(() => {}); // best effort; the next move saves again
  }, [wordId, progress.language]);
  const persistRef = useRef(persist);
  persistRef.current = persist;
  const stepRef = useRef(step);
  stepRef.current = step;
  const scoresRef = useRef(scores);
  scoresRef.current = scores;

  const stopVoice = useCallback(() => { cancelSpeech(); setSpeaking(false); }, []);

  // ---- microphone and rating (same flow as Sentence Mode) ----
  const pron = usePronunciation({
    lang,
    learner,
    onResult: (r) => {
      setResult(r);
      const next = scoresRef.current.map((s, k) => (k === stepRef.current - 1 ? r.score : s));
      setScores(next);
      persistRef.current(stepRef.current, next);
    },
  });

  // ---- opening the lesson: resume a saved one, or make a new one ----
  const load = useCallback(async (restart: boolean) => {
    lastRestart.current = restart;
    setLoadError(null); setLesson(null); setStep(0); setScores([]); setResult(null);
    setSummary(false); setSaved(null); setSaveError(null); setExplain(false); setImgFailed(false);
    try {
      const l = await api.word.start(wordId, { ...learner, restart });
      setLesson(l);
      setStep(l.step);
      setScores(padScores(l.scores, l.sentences.length));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't create the lesson");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordId, progress.language, progress.nativeLanguage, progress.level]);

  useEffect(() => {
    if (startedFor.current === wordId) return; // also reloads when "Next word" moves to another word
    const first = startedFor.current === null;
    startedFor.current = wordId;
    if (first) setPrefs(loadPrefs());
    const restart = new URLSearchParams(window.location.search).get("restart") === "1";
    if (restart) window.history.replaceState(null, "", window.location.pathname); // a refresh must not restart again
    load(restart);
  }, [wordId, load]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const check = () => setNoVoice(!hasVoiceFor(lang));
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, [lang]);

  // ---- listening to the word or the sentence ----
  const play = useCallback(() => {
    if (!lesson) return;
    const text = step === 0 ? lesson.word : lesson.sentences[step - 1]?.sentence;
    if (!text) return;
    setSpeaking(true);
    speak(text, lang, prefs.slow ? 0.6 : 0.95, () => setSpeaking(false));
  }, [lesson, step, lang, prefs.slow]);
  const playRef = useRef(play);
  playRef.current = play;

  useEffect(() => {
    if (!lesson || summary || !prefs.autoplay || result) return;
    const t = setTimeout(() => playRef.current(), 400);
    return () => { clearTimeout(t); stopVoice(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, step, summary, prefs.autoplay]);

  useEffect(() => () => stopVoice(), [stopVoice]);

  // ---- moving on ----
  const finish = async (final: (number | null)[]) => {
    setSummary(true);
    stopVoice();
    try {
      const r = await api.word.complete({ wordId, language: progress.language, scores: final });
      setSaved({ average: r.average, passed: r.passed });
      reloadUnits();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Couldn't save your result");
    }
  };

  const go = (nextScores: (number | null)[]) => {
    stopVoice(); setResult(null); pron.setError(null); setExplain(false);
    if (step < n) { setStep(step + 1); persist(step + 1, nextScores); }
    else finish(nextScores);
  };
  const skip = () => { const ns = scores.map((s, k) => (k === step - 1 ? null : s)); setScores(ns); go(ns); };
  const retry = () => {
    const ns = scores.map((s, k) => (k === step - 1 ? null : s));
    setScores(ns); setResult(null); pron.setError(null); persist(step, ns);
  };
  const close = () => { stopVoice(); router.push("/word"); };
  const onMic = () => (pron.mic === "listening" ? pron.stop() : pron.mic === "idle" && sentence ? (stopVoice(), pron.start(sentence.sentence)) : undefined);

  const next = nextWordId(units, wordId);

return (
    <>
      <Stage mode="word" title="Word Mode" onClose={close} at={lesson && !summary ? step + 1 : undefined} of={n + 1}
        controls={<VoiceControls prefs={prefs} onPrefs={updatePrefs} onStop={stopVoice} />}>
        {loadError ? <LoadFailed text={loadError} onRetry={() => load(lastRestart.current)} onBack={close} />
          : !lesson ? <Preparing text="Preparing your word…" />
          : summary ? (
            <LessonResult lead={<p className="mb-3 text-lg font-semibold"><span lang={lang}>{lesson.word}</span>, {lesson.translation}</p>}
              empty={scores.every((s) => s === null) ? { title: "No sentences practised", text: "You skipped every sentence, so nothing was saved." } : null}
              saved={saved} saveError={saveError} passedTitle="Word learned!" need={`You need an average of ${PASS_SCORE}.0 to complete this word.`} lang={lang}
              lines={lesson.sentences.map((s, i) => ({ text: s.sentence, score: scores[i] ?? null }))}>
              <button onClick={() => load(true)} className={QUIET_BTN}>Practise again</button>
              <button onClick={() => router.push("/word")} className={QUIET_BTN}>Back to words</button>
              {next && <button onClick={() => router.push(`/word/${next}`)} className={MAIN_BTN}>Next word</button>}
            </LessonResult>
          ) : step === 0 ? (
            <div className="my-auto py-2">
              {/* the word: its photo beside (on phones above) a block with the word, its sound and its meaning */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="pop bubble tail-br relative aspect-[4/3] overflow-hidden bg-surface-2 sm:aspect-auto sm:min-h-[24rem]">
                  <Cover src={imgFailed ? null : lesson.image?.url} seed={lesson.wordId} title={lesson.word} mode="word" eager size={72} />
                </div>
                <section style={{ "--i": 1 } as React.CSSProperties} className={`pop bubble tail-tl flex flex-col items-start p-6 sm:p-8 ${toneOf("word")}`}>
                  <h2 lang={lang} dir="auto" className={`text-balance break-words font-display font-extrabold leading-tight ${lesson.word.length > 11 ? "text-3xl" : "text-5xl"}`}>{lesson.word}</h2>
                  <p className="mt-2 text-xl font-medium">{lesson.translation}</p>
                  <HearButton speaking={speaking} onClick={play} label="Play the word" className="mt-6 bg-canvas text-ink hover:bg-ink hover:text-canvas">Hear it</HearButton>
                  <button onClick={() => { stopVoice(); setStep(1); persist(1, scores); }} className={`${DARK_BTN} mt-6 w-full sm:mt-auto`}>Continue</button>
                </section>
              </div>
              {lesson.image && !imgFailed && <PhotoCredit image={lesson.image} />}
              {noVoice && <div className="mt-4"><NoVoice language={progress.language} /></div>}
            </div>
          ) : sentence && (
            <>
              <SayCard key={step} mode="word" lead={<><span lang={lang}>{lesson.word}</span>, {lesson.translation}</>} text={sentence.sentence} translation={prefs.showTranslation ? sentence.translation : null}
                result={result} lang={lang} speaking={speaking} onPlay={play} onExplain={() => setExplain(true)} />
              {result ? <div className="mt-3"><Review r={result} last={step === n} onRetry={retry} onNext={() => go(scores)} /></div> : (
                <MicDock state={pron.mic} live={pron.live} canListen={pron.canListen} noVoice={noVoice} language={progress.language} error={pron.error} onMic={onMic} onSkip={skip} />
              )}
            </>
          )}
      </Stage>

      {explain && sentence && (
        <Modal label="Explanation" onClose={() => setExplain(false)}>
          <h2 className="pr-10 text-2xl font-extrabold">Explanation</h2>
          <div className={`bubble tail-tl mt-5 p-5 ${toneOf("word")}`}>
            <p lang={lang} dir="auto" className="font-display text-xl font-extrabold leading-snug">{sentence.sentence}</p>
            <p className="mt-1.5 font-medium">{sentence.translation}</p>
          </div>
          {sentence.chunks.length > 0 ? (
            <dl className="mt-5 space-y-5">
              {sentence.chunks.map((c, i) => (
                <div key={i}>
                  <dt><span lang={lang} className="font-display text-lg font-extrabold">{c.text}</span>{c.meaning && <span className="text-muted">, {c.meaning}</span>}</dt>
                  {c.explanation && <dd className="mt-1 leading-relaxed">{c.explanation}</dd>}
                </div>
              ))}
            </dl>
          ) : <p className="mt-5 leading-relaxed">{sentence.note || "No extra notes for this sentence."}</p>}
        </Modal>
      )}
    </>
  );
}
