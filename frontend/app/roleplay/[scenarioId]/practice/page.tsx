"use client";
import { Cover } from "@/components/mode/ModeShell";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, RotateCcw } from "lucide-react";
import { Switch } from "@/components/mode/parts";
import { MenuItem, TalkScreen, type Tr } from "@/components/mode/TalkScreen";
import type { Review } from "@/components/mode/Feedback";
import { useRoleplay } from "@/components/roleplay/RoleplayProvider";
import { api, type Msg, type RoleplayFeedback, type RoleplayStart } from "@/lib/api";
import { useRoleplayId } from "@/lib/roleplay";
import { loadPrefs, savePrefs, type SentencePrefs } from "@/lib/sentence";
import { SPEECH_LANG } from "@/lib/modes";
import { cancelSpeech, createRecognition, hasVoiceFor, speak } from "@/lib/speech";


// Step 3: the chat. The AI plays the partner (Coworker, Barista, ...); the right panel reviews each of the learner's messages.
export default function RoleplayPracticePage() {
  const scenarioId = useRoleplayId();
  const router = useRouter();
  const { progress, scenarios } = useRoleplay();
  const learner = { targetLanguage: progress.language, nativeLanguage: progress.nativeLanguage, level: progress.level };
  const lang = SPEECH_LANG[progress.language] ?? "en-US";
  const cover = scenarios?.scenarios.find((s) => s.id === scenarioId)?.cover ?? null; // the partner's avatar

  const [intro, setIntro] = useState<RoleplayStart | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [reviews, setReviews] = useState<Record<number, Review>>({});
  const [tr, setTr] = useState<Record<number, Tr>>({});
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState<string | null>(null); // "m<i>" for a bubble, "r<i>" for a corrected line
  const [noVoice, setNoVoice] = useState(false);
  const [prefs, setPrefs] = useState<SentencePrefs>({ autoplay: true, slow: false, showTranslation: true });
  const started = useRef(false);
  const recRef = useRef<any>(null);

  const updatePrefs = (patch: Partial<SentencePrefs>) => setPrefs((p) => { const n = { ...p, ...patch }; savePrefs(n); return n; });

  const speakText = useCallback((id: string, t: string) => {
    setSpeaking(id);
    speak(t, lang, prefs.slow ? 0.6 : 0.95, () => setSpeaking((c) => (c === id ? null : c)));
  }, [lang, prefs.slow]);
  const speakRef = useRef(speakText);
  speakRef.current = speakText;
  const autoplayRef = useRef(prefs.autoplay);
  autoplayRef.current = prefs.autoplay;

  // ---- load: continue the saved chat, otherwise ask the partner to open a new one (fresh = throw the saved one away) ----
  const load = useCallback(async (fresh = false) => {
    setLoadError(null); setIntro(null); setMsgs([]); setReviews({}); setTr({}); setError(null); setText("");
    try {
      if (fresh) {
        await api.roleplay.clear(scenarioId).catch(() => {}); // if this fails, the first save overwrites the old chat anyway
      } else {
        const { session } = await api.roleplay.session(scenarioId).catch(() => ({ session: null }));
        if (session) {
          setIntro(session.intro); setMsgs(session.messages);
          setReviews(Object.fromEntries(Object.entries(session.reviews).map(([k, data]) => [Number(k), { state: "done" as const, data }])));
          setTr(Object.fromEntries(Object.entries(session.translations).map(([k, text]) => [Number(k), { text, open: false }])));
          return;
        }
      }
      const s = await api.roleplay.start(scenarioId, learner);
      setIntro(s); setMsgs([{ role: "assistant", content: s.opening }]);
      if (autoplayRef.current) setTimeout(() => speakRef.current("m0", s.opening), 450);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't start the roleplay");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId, progress.language, progress.level, progress.nativeLanguage]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setPrefs(loadPrefs());
    // ?restart=1 (the intro page's "Start over") is removed at once, so a refresh continues instead of restarting
    const restart = new URLSearchParams(window.location.search).get("restart") === "1";
    if (restart) window.history.replaceState(null, "", window.location.pathname);
    load(restart);
  }, [load]);

  // save the chat on the server after every change (not while the partner is answering, so a half turn is never stored);
  // lookups that are still running are left out, they would stay "loading" forever
  useEffect(() => {
    if (!intro || busy || !msgs.some((m) => m.role === "user")) return;
    const t = setTimeout(() => {
      const rv: Record<string, RoleplayFeedback> = {};
      for (const [k, r] of Object.entries(reviews)) if (r.state === "done") rv[k] = r.data;
      const tv: Record<string, string> = {};
      for (const [k, v] of Object.entries(tr)) if (v.text) tv[k] = v.text;
      api.roleplay.save({ scenarioId, messages: msgs, reviews: rv, translations: tv }).catch(() => {}); // best effort, like Word Mode
    }, 800);
    return () => clearTimeout(t);
  }, [intro, busy, msgs, reviews, tr, scenarioId]);

  // warn when the browser has no voice for this language
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const check = () => setNoVoice(!hasVoiceFor(lang));
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, [lang]);

  useEffect(() => () => { cancelSpeech(); recRef.current?.abort?.(); }, []);

  // ---- review of one learner message ----
  const review = useCallback(async (i: number, message: string) => {
    setReviews((r) => ({ ...r, [i]: { state: "loading" } }));
    try {
      const data = await api.roleplay.feedback({ ...learner, message });
      setReviews((r) => ({ ...r, [i]: { state: "done", data } }));
    } catch (e) {
      setReviews((r) => ({ ...r, [i]: { state: "error", error: e instanceof Error ? e.message : "Couldn't check this message" } }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress.language, progress.level, progress.nativeLanguage]);

  // ---- sending ----
  const send = async (raw: string) => {
    const t = raw.trim();
    if (!t || busy || !intro) return;
    cancelSpeech(); setSpeaking(null);
    const i = msgs.length; // index of the learner's new message
    const next: Msg[] = [...msgs, { role: "user", content: t }];
    setMsgs(next); setText(""); setBusy(true); setError(null);
    review(i, t); // the partner's answer and the review run in parallel
    try {
      const { reply } = await api.roleplay.reply({ ...learner, scenarioId, messages: next.slice(-20) });
      setMsgs((m) => [...m, { role: "assistant", content: reply }]);
      if (autoplayRef.current) speakRef.current(`m${i + 1}`, reply);
    } catch (e) {
      // take the message back so it can be sent again
      setMsgs((m) => m.slice(0, i));
      setReviews((r) => { const n = { ...r }; delete n[i]; return n; });
      setText(t);
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };
  const sendRef = useRef(send);
  sendRef.current = send;

  const listen = () => {
    if (listening) return recRef.current?.stop();
    const rec = createRecognition(lang);
    if (!rec) return setError("Speech recognition isn't supported in this browser. Use Chrome or Edge, or type instead.");
    cancelSpeech(); setSpeaking(null); setError(null);
    let heard = "";
    rec.onresult = (e: any) => {
      let s = "";
      for (let k = 0; k < e.results.length; k++) s += e.results[k][0].transcript + " ";
      heard = s.trim();
      setText(heard); // shown live in the input
    };
    rec.onerror = (e: any) => {
      if (e?.error === "not-allowed" || e?.error === "service-not-allowed") setError("The browser blocked the microphone. Allow it for this site and try again.");
      else if (e?.error === "no-speech") setError("I didn't hear anything. Tap the mic and try again.");
    };
    rec.onend = () => { setListening(false); recRef.current = null; if (heard) sendRef.current(heard); };
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  // ---- translate button on the partner's bubbles ----
  const toggleTranslate = async (i: number) => {
    const cur = tr[i];
    if (cur?.loading) return;
    if (cur?.text) return setTr((t) => ({ ...t, [i]: { ...cur, open: !cur.open } }));
    setTr((t) => ({ ...t, [i]: { loading: true, open: true } }));
    try {
      const { translation } = await api.roleplay.translate({ ...learner, text: msgs[i].content });
      setTr((t) => ({ ...t, [i]: { text: translation, open: true } }));
    } catch (e) {
      setTr((t) => { const n = { ...t }; delete n[i]; return n; });
      setError(e instanceof Error ? e.message : "Couldn't translate this message");
    }
  };

  const restart = () => {
    if (msgs.length > 1 && !window.confirm("Start this roleplay over? The conversation so far will be cleared.")) return;
    cancelSpeech(); setSpeaking(null);
    load(true);
  };
  const close = () => { cancelSpeech(); router.push("/roleplay"); };

  const partner = intro?.partner ?? { name: "Partner", emoji: "" };

return (
    <TalkScreen mode="roleplay" title={intro?.title ?? "Roleplays"} name={partner.name} avatar={<Cover src={cover} seed={partner.name} title={partner.name} mode="roleplay" eager size={24} />}
      onClose={close} sound={prefs.autoplay} onSound={() => { updatePrefs({ autoplay: !prefs.autoplay }); cancelSpeech(); setSpeaking(null); }}
      menu={(
        <>
          <Switch label="Slow speech" on={prefs.slow} onChange={(slow) => updatePrefs({ slow })} />
          <MenuItem icon={RotateCcw} title="Restart roleplay" onClick={restart} disabled={!intro} />
          <MenuItem icon={LayoutGrid} title="Change scenario" onClick={close} />
        </>
      )}
      info={{ label: "About this roleplay", body: (
        <>
          <h2 className="pr-10 text-2xl font-extrabold">{intro?.title ?? "Roleplay"}</h2>
          <p className="mt-3 leading-relaxed">{intro?.scenario}</p>
          <h3 className="mt-5 text-lg font-extrabold">Your tasks</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5">{intro?.tasks.map((t) => <li key={t}>{t}</li>)}</ol>
          <p className="mt-4 text-sm text-muted">You are talking to: {partner.name}. {progress.language}, {progress.level}. Feedback in {progress.nativeLanguage}.</p>
        </>
      ) }}
      loading={intro ? null : "Getting the scene ready…"} loadError={loadError} onReload={() => load()}
      msgs={msgs} reviews={reviews} tr={tr} speaking={speaking} lang={lang} language={progress.language} nativeLanguage={progress.nativeLanguage} noVoice={noVoice}
      onSpeak={speakText} onTranslate={toggleTranslate} onRetryReview={(i) => review(i, msgs[i].content)}
      busy={busy} error={error} text={text} onText={setText} onSend={send} listening={listening} onListen={listen} />
  );
}
