"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Review } from "@/components/PronunciationReview";
import { MicDock, SayCard } from "@/components/mode/Say";
import { LessonResult, Stage } from "@/components/mode/Stage";
import { LoadFailed, MAIN_BTN, Preparing, QUIET_BTN, VoiceControls } from "@/components/mode/parts";
import { useSentence } from "@/components/sentence/SentenceProvider";
import { api, type PronunciationResult, type SentenceItem } from "@/lib/api";
import { PASS_SCORE, loadPrefs, savePrefs, sessionKey, useSkillId, type SentencePrefs } from "@/lib/sentence";
import { SPEECH_LANG } from "@/lib/modes";
import {
  cancelSpeech, createRecognition, hasVoiceFor, speak, supportsSpeechRecognition,
} from "@/lib/speech";

type Res = PronunciationResult | "skipped" | null; // null = not attempted yet
type Mic = "idle" | "listening" | "evaluating";
type Saved = { average: number; passed: boolean } | null;

// Page 2: five AI sentences. Listen, speak, get a 1-5 rating.
export default function SentencePracticePage() {
  const skillId = useSkillId();
  const router = useRouter();
  const { progress, units, reloadUnits } = useSentence();
  const skill = units?.units.flatMap((u) => u.skills).find((k) => k.id === skillId);
  const learner = { targetLanguage: progress.language, nativeLanguage: progress.nativeLanguage, level: progress.level };
  const lang = SPEECH_LANG[progress.language] ?? "en-US";
  const key = sessionKey(skillId, progress.language, progress.level, progress.nativeLanguage);

  const [items, setItems] = useState<SentenceItem[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<Res[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mic, setMic] = useState<Mic>("idle");
  const [live, setLive] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showNote, setShowNote] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  const [canListen, setCanListen] = useState(true);
  const [prefs, setPrefs] = useState<SentencePrefs>({ autoplay: true, slow: false, showTranslation: true });
  const [summary, setSummary] = useState(false);
  const [saved, setSaved] = useState<Saved>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const recRef = useRef<any>(null);
  const started = useRef(false);

  const updatePrefs = (patch: Partial<SentencePrefs>) => setPrefs((p) => { const n = { ...p, ...patch }; savePrefs(n); return n; });

  // ---- load: restore an unfinished session, otherwise ask the server for a set of 5 sentences ----
  const load = useCallback(async () => {
    setLoadError(null); setItems(null); setIdx(0); setResults([]); setSummary(false); setSaved(null);
    setSaveError(null); setError(null); setShowNote(false); setMic("idle");
    if (!skillId) { setLoadError("Couldn't tell which skill to practise. Go back and pick one."); return; }
    try {
      const s = await api.sentence.session(skillId, learner);
      setItems(s.items); setResults(s.items.map(() => null));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't create sentences");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skillId, progress.language, progress.level, progress.nativeLanguage]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setPrefs(loadPrefs());
    setCanListen(supportsSpeechRecognition());
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const s = JSON.parse(raw);
        if (Array.isArray(s.items) && s.items.length && Array.isArray(s.results)) {
          setItems(s.items); setResults(s.results); setIdx(Math.min(s.idx ?? 0, s.items.length - 1));
          return;
        }
      }
    } catch {}
    load();
  }, [key, load]);

  // keep the session across refreshes until it is finished
  useEffect(() => {
    if (items && !summary) {
      try { sessionStorage.setItem(key, JSON.stringify({ items, idx, results })); } catch {}
    }
  }, [items, idx, results, summary, key]);

  // warn when the browser has no voice for this language
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const check = () => setNoVoice(!hasVoiceFor(lang));
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, [lang]);

  // ---- listening to the sentence ----
  const play = useCallback(() => {
    if (!items) return;
    setSpeaking(true);
    speak(items[idx].sentence, lang, prefs.slow ? 0.6 : 0.95, () => setSpeaking(false));
  }, [items, idx, lang, prefs.slow]);
  const playRef = useRef(play);
  playRef.current = play;

  const current = items?.[idx];
  const result = results[idx];
  const scored = result && result !== "skipped" ? result : null;

  useEffect(() => {
    if (!items || summary || !prefs.autoplay || results[idx]) return;
    const t = setTimeout(() => playRef.current(), 400);
    return () => { clearTimeout(t); cancelSpeech(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, idx, summary, prefs.autoplay]);

  useEffect(() => () => { recRef.current?.abort?.(); cancelSpeech(); }, []);

  // ---- speaking the sentence ----
  const evaluate = async (i: number, sentence: string, transcript: string, confidence?: number) => {
    setMic("evaluating");
    try {
      const r = await api.sentence.evaluate({ ...learner, sentence, transcript, confidence });
      setResults((prev) => prev.map((x, k) => (k === i ? r : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't check your pronunciation");
    } finally {
      setMic("idle"); setLive("");
    }
  };

  const startListening = () => {
    if (!current) return;
    const rec = createRecognition(lang);
    if (!rec) return setError("Speech recognition isn't supported in this browser. Please use Chrome or Edge.");
    cancelSpeech(); setSpeaking(false); setError(null); setLive("");

    const i = idx, sentence = current.sentence;
    let transcript = "", confidence: number | undefined, failed = false;
    rec.onresult = (e: any) => {
      let t = ""; const conf: number[] = [];
      for (let k = 0; k < e.results.length; k++) {
        t += e.results[k][0].transcript + " ";
        if (e.results[k].isFinal && e.results[k][0].confidence > 0) conf.push(e.results[k][0].confidence);
      }
      transcript = t.trim();
      confidence = conf.length ? conf.reduce((a, b) => a + b, 0) / conf.length : undefined;
      setLive(transcript);
    };
    rec.onerror = (e: any) => {
      if (e.error === "aborted") return;
      failed = true;
      setError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Microphone access is blocked. Allow it in your browser's address bar, then try again."
          : e.error === "no-speech" ? "I didn't hear anything. Tap the mic and try again."
          : e.error === "network" ? "Speech recognition needs an internet connection."
          : e.error === "audio-capture" ? "No microphone was found."
          : "Couldn't listen. Please try again.",
      );
    };
    rec.onend = () => {
      recRef.current = null;
      if (failed) return setMic("idle");
      if (!transcript) { setError("I didn't hear anything. Tap the mic and try again."); return setMic("idle"); }
      evaluate(i, sentence, transcript, confidence);
    };
    recRef.current = rec;
    try { rec.start(); setMic("listening"); } catch { setError("Couldn't start the microphone. Please try again."); }
  };

  const onMic = () => (mic === "listening" ? recRef.current?.stop() : mic === "idle" ? startListening() : undefined);

  // ---- moving on ----
  const finish = async (final: Res[]) => {
    const scores = final.filter((r): r is PronunciationResult => !!r && r !== "skipped").map((r) => r.score);
    setSummary(true); cancelSpeech();
    try { sessionStorage.removeItem(key); } catch {}
    if (scores.length === 0) return setSaved({ average: 0, passed: false }); // everything skipped: nothing to save
    try {
      const r = await api.sentence.complete({ skillId, scores });
      setSaved({ average: r.average, passed: r.passed });
      reloadUnits();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Couldn't save your result");
    }
  };

  const advance = (next: Res[]) => {
    cancelSpeech(); setSpeaking(false); setError(null); setLive(""); setShowNote(false);
    if (items && idx < items.length - 1) setIdx(idx + 1);
    else finish(next);
  };
  const skip = () => { const next = results.map((r, k) => (k === idx ? ("skipped" as const) : r)); setResults(next); advance(next); };
  const retry = () => { setResults((p) => p.map((r, k) => (k === idx ? null : r))); setError(null); };
  const close = () => { cancelSpeech(); router.push(`/sentence/${skillId}`); };

  // ---- render ----
  const practising = !!items && !summary;
  const done = results.filter((r) => r && r !== "skipped").length;

return (
    <Stage mode="sentence" title={skill?.title ?? "Sentence Mode"} onClose={close} at={practising ? idx + 1 : undefined} of={items?.length}
      controls={<VoiceControls prefs={prefs} onPrefs={updatePrefs} onStop={cancelSpeech} />}>
      {loadError ? <LoadFailed text={loadError} onRetry={load} onBack={close} />
        : !items ? <Preparing text={`Writing ${skill ? `“${skill.title}” ` : ""}sentences for you…`} />
        : summary ? (
          <LessonResult empty={done === 0 ? { title: "No sentences practised", text: "You skipped every sentence, so nothing was saved." } : null}
            saved={saved} saveError={saveError} passedTitle="Skill completed!" need={`You need an average of ${PASS_SCORE}.0 to complete this skill.`} lang={lang}
            lines={items.map((it, i) => { const r = results[i]; return { text: it.sentence, score: r && r !== "skipped" ? r.score : null }; })}>
            <button onClick={() => { started.current = true; load(); }} className={QUIET_BTN}>Practise again</button>
            <button onClick={() => router.push("/sentence")} className={MAIN_BTN}>Back to units</button>
          </LessonResult>
        ) : (
          <>
            <SayCard key={idx} mode="sentence" text={current!.sentence} translation={prefs.showTranslation ? current!.translation : null} result={scored} lang={lang}
              speaking={speaking} onPlay={play} onExplain={() => setShowNote((s) => !s)} explained={showNote}>
              {showNote && <p className="mt-4 max-w-[60ch] rounded-2xl bg-canvas p-4 leading-relaxed text-ink">{current!.note || "No extra notes for this sentence."}</p>}
            </SayCard>
            {scored ? <div className="mt-3"><Review r={scored} last={idx === items.length - 1} onRetry={retry} onNext={() => advance(results)} /></div> : (
              <MicDock state={mic} live={live} canListen={canListen} noVoice={noVoice} language={progress.language} error={error} onMic={onMic} onSkip={skip} />
            )}
          </>
        )}
    </Stage>
  );
}
