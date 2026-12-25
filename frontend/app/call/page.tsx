"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { History, Info, Languages, MessageSquareText, MoreVertical, PhoneCall, RotateCw, Settings, Sparkles, Speech, UserRound, X, type LucideIcon } from "lucide-react";
import { ErrorText, Modal } from "@/components/Modal";
import { useCall } from "@/components/call/CallProvider";
import { ConfirmNew, HistoryDialog, TalkSettings, TutorPicker } from "@/components/mode/Dialogs";
import { FeedbackEmpty, FeedbackList, type Review as ReviewOf } from "@/components/mode/Feedback";
import { toneOf } from "@/components/mode/ModeShell";
import { Drop, LoadFailed, MAIN_BTN, MicButton, NoVoice, Preparing, QUIET_BTN, ROUND_DARK } from "@/components/mode/parts";
import { MenuItem } from "@/components/mode/TalkScreen";
import { ThemeMenuItem } from "@/components/theme/ThemeToggle";
import { api, type CallAdvanced, type CallFeedback, type CallSaved, type Msg } from "@/lib/api";
import { DEFAULT_CALL_PREFS, loadCallPrefs, saveCallPrefs, type CallPrefs } from "@/lib/call";
import { SPEEDS, tutorImg } from "@/lib/chat";
import { SPEECH_LANG } from "@/lib/modes";
import { cancelSpeech, createRecognition, hasVoiceFor, speak } from "@/lib/speech";

// Reviews are keyed by the message's index in `msgs`
type Review = ReviewOf<CallFeedback>;
type Adv = { state: "loading" } | { state: "error"; error: string } | { state: "done"; data: CallAdvanced };
type Tr = { text?: string; loading?: boolean };
type Dialog = null | "history" | "tutor" | "confirm" | "settings";

const fmt = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const mm = String(m).padStart(2, "0"), ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

/** One of the small controls beside the microphone, with its name under it. */
function Control({ icon: Icon, name, label, on, onClick, disabled }: { icon: LucideIcon; name: string; label: string; on?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={on} className="group flex w-14 flex-col items-center gap-1 text-xs font-semibold disabled:opacity-40 sm:w-16">
      <span className={`grid h-12 w-12 place-items-center rounded-full transition-colors ${on ? "bg-mint text-night" : "bg-surface-2 group-hover:bg-surface-3"}`}><Icon size={20} aria-hidden="true" /></span>
      {name}
    </button>
  );
}
const hasUser = (m: Msg[]) => m.some((x) => x.role === "user");

// Call Mode: an audio-only phone call with an AI tutor. The right panel reviews what the learner said.
export default function CallPage() {
  const router = useRouter();
  const { progress, updateSettings } = useCall();
  const learner = { targetLanguage: progress.language, nativeLanguage: progress.nativeLanguage, level: progress.level };
  const lang = SPEECH_LANG[progress.language] ?? "en-US";

  const [tutor, setTutor] = useState(DEFAULT_CALL_PREFS.tutor);
  const [prefs, setPrefs] = useState<CallPrefs>(DEFAULT_CALL_PREFS);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [reviews, setReviews] = useState<Record<number, Review>>({});
  const [tr, setTr] = useState<Record<number, Tr>>({});
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState(""); // live transcript while the mic is open
  const [connected, setConnected] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false); // the tutor is talking
  const [hearing, setHearing] = useState<string | null>(null); // "r<i>" while a corrected line is read aloud
  const [voiceOn, setVoiceOn] = useState(true); // the first control: the tutor's voice
  const [captionOn, setCaptionOn] = useState(false); // the translate control: the tutor's last line + its translation
  const [noVoice, setNoVoice] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [adv, setAdv] = useState<Adv | null>(null);

  // refs: the latest values for code that runs later (callbacks after a request, speech and mic events)
  const learnerRef = useRef(learner); learnerRef.current = learner;
  const prefsRef = useRef(prefs); prefsRef.current = prefs;
  const tutorRef = useRef(tutor); tutorRef.current = tutor;
  const snap = useRef({ msgs, reviews, tr, tutor, seconds }); snap.current = { msgs, reviews, tr, tutor, seconds };
  const switching = useRef(false); // true while the call is being swapped, so a delayed save cannot write the old call into the new one
  const generation = useRef(0); // bumped whenever a call is replaced, so answers to the old call are dropped
  const loadedLang = useRef<string | null>(null);
  const callStart = useRef(0);
  const recRef = useRef<any>(null);

  const updatePrefs = (patch: Partial<CallPrefs>) => setPrefs((p) => { const n = { ...p, ...patch }; saveCallPrefs(n); return n; });

  const say = useCallback((t: string) => {
    setSpeaking(true);
    speak(t, lang, SPEEDS[prefsRef.current.speed], () => setSpeaking(false));
  }, [lang]);
  const sayRef = useRef(say);
  sayRef.current = say;
  const voiceRef = useRef(voiceOn);
  voiceRef.current = voiceOn;

  /** Closes the microphone without sending what it heard so far. */
  const stopMic = useCallback(() => {
    const r = recRef.current;
    if (r) { r.onend = null; r.onerror = null; r.onresult = null; try { r.abort?.(); } catch { /* already closed */ } recRef.current = null; }
    setListening(false); setHeard("");
  }, []);

  // ---- starting, resuming and leaving calls ----
  const resetCall = useCallback(() => {
    generation.current++;
    cancelSpeech(); setSpeaking(false); stopMic();
    setLoadError(null); setConnected(false); setMsgs([]); setReviews({}); setTr({}); setError(null); setAdv(null); setSeconds(0); setHearing(null);
  }, [stopMic]);

  /** The tutor picks up and says the first line. An earlier call that is still open goes to the history first. */
  const begin = useCallback(async () => {
    await api.call.archive().catch(() => {}); // best effort
    const s = await api.call.start({ ...learnerRef.current, tutor: tutorRef.current });
    setMsgs([{ role: "assistant", content: s.opening }]);
    setConnected(true);
    callStart.current = Date.now();
    if (voiceRef.current) setTimeout(() => sayRef.current(s.opening), 400);
  }, []);

  const connect = useCallback(async () => {
    resetCall();
    try { await begin(); } catch (e) { setLoadError(e instanceof Error ? e.message : "Couldn't start the call"); }
  }, [resetCall, begin]);

  /** Shows a call from the history: its messages, the reviews, and the clock carries on from where it stopped. */
  const applySession = useCallback((s: CallSaved) => {
    tutorRef.current = s.tutor; setTutor(s.tutor);
    setMsgs(s.messages);
    setReviews(Object.fromEntries(Object.entries(s.reviews).map(([k, data]) => [Number(k), { state: "done" as const, data }])));
    setTr(Object.fromEntries(Object.entries(s.translations).map(([k, t]) => [Number(k), { text: t }])));
    setSeconds(s.seconds);
    callStart.current = Date.now() - s.seconds * 1000;
    setConnected(true);
  }, []);

  // first visit, and again whenever the target language changes (calls are kept per language)
  useEffect(() => {
    if (loadedLang.current === null) {
      const p = loadCallPrefs();
      prefsRef.current = p; tutorRef.current = p.tutor; setPrefs(p); setTutor(p.tutor);
    }
    if (loadedLang.current === progress.language) return;
    loadedLang.current = progress.language;
    connect().finally(() => { switching.current = false; });
  }, [progress.language, connect]);

  // the call timer
  useEffect(() => {
    if (!connected) return;
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - callStart.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, [connected]);

  /** Saves the open call now (the learner's first words create it on the server). */
  const saveNow = useCallback(async () => {
    const s = snap.current;
    if (!hasUser(s.msgs)) return;
    const rv: Record<string, CallFeedback> = {};
    for (const [k, r] of Object.entries(s.reviews)) if (r.state === "done") rv[k] = r.data;
    const tv: Record<string, string> = {};
    for (const [k, v] of Object.entries(s.tr)) if (v.text) tv[k] = v.text; // lookups still running are left out
    await api.call.save({ tutor: s.tutor, messages: s.msgs, reviews: rv, translations: tv, seconds: s.seconds }).catch(() => {}); // best effort
  }, []);

  // save after every change (not while the tutor is answering, so a half turn is never stored)
  useEffect(() => {
    if (!connected || busy || !hasUser(msgs)) return;
    const t = setTimeout(() => { if (!switching.current) saveNow(); }, 800);
    return () => clearTimeout(t);
  }, [connected, busy, msgs, reviews, tr, tutor, saveNow]);

  // warn when the browser has no voice for this language
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const check = () => setNoVoice(!hasVoiceFor(lang));
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, [lang]);

  useEffect(() => () => { cancelSpeech(); stopMic(); }, [stopMic]);

  // ---- review of one spoken message ----
  const review = useCallback(async (i: number, message: string) => {
    const g = generation.current;
    setReviews((r) => ({ ...r, [i]: { state: "loading" } }));
    try {
      const data = await api.call.feedback({ ...learnerRef.current, message });
      if (g !== generation.current) return; // the call was replaced meanwhile
      setReviews((r) => ({ ...r, [i]: { state: "done", data } }));
    } catch (e) {
      if (g !== generation.current) return;
      setReviews((r) => ({ ...r, [i]: { state: "error", error: e instanceof Error ? e.message : "Couldn't check this message" } }));
    }
  }, []);

  // ---- sending what the learner said ----
  const send = async (raw: string) => {
    const t = raw.trim();
    if (!t || busy || !connected) return;
    cancelSpeech(); setSpeaking(false);
    const g = generation.current;
    const i = msgs.length; // index of the learner's new message
    const next: Msg[] = [...msgs, { role: "user", content: t }];
    setMsgs(next); setBusy(true); setError(null);
    review(i, t); // the tutor's answer and the review run in parallel
    try {
      const { reply } = await api.call.reply({ ...learner, tutor, messages: next.slice(-20) });
      if (g !== generation.current) return;
      setMsgs((m) => [...m, { role: "assistant", content: reply }]);
      if (voiceRef.current) sayRef.current(reply);
    } catch (e) {
      if (g !== generation.current) return;
      // take the message back so the learner can say it again
      setMsgs((m) => m.slice(0, i));
      setReviews((r) => { const n = { ...r }; delete n[i]; return n; });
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
    if (!rec) return setError("Speech recognition isn't supported in this browser. Use Chrome or Edge.");
    cancelSpeech(); setSpeaking(false); setHearing(null); setError(null); setHeard("");
    let text = "";
    rec.onresult = (e: any) => {
      let s = "";
      for (let k = 0; k < e.results.length; k++) s += e.results[k][0].transcript + " ";
      text = s.trim();
      setHeard(text); // shown live in the panel
    };
    rec.onerror = (e: any) => {
      if (e?.error === "not-allowed" || e?.error === "service-not-allowed") setError("The browser blocked the microphone. Allow it for this site and try again.");
      else if (e?.error === "no-speech") setError("I didn't hear anything. Tap the mic and try again.");
    };
    rec.onend = () => { setListening(false); setHeard(""); recRef.current = null; if (text) sendRef.current(text); };
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  // ---- the translate control: the tutor's last line and its translation ----
  const lastTutor = (() => { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].role === "assistant") return i; return -1; })();
  const translateLast = useCallback(async (i: number) => {
    if (i < 0 || tr[i]?.text || tr[i]?.loading) return;
    const g = generation.current;
    setTr((t) => ({ ...t, [i]: { loading: true } }));
    try {
      const { translation } = await api.call.translate({ ...learnerRef.current, text: msgs[i].content });
      if (g !== generation.current) return;
      setTr((t) => ({ ...t, [i]: { text: translation } }));
    } catch (e) {
      if (g !== generation.current) return;
      setTr((t) => { const n = { ...t }; delete n[i]; return n; });
      setCaptionOn(false);
      setError(e instanceof Error ? e.message : "Couldn't translate this message");
    }
  }, [tr, msgs]);
  useEffect(() => { if (captionOn) translateLast(lastTutor); }, [captionOn, lastTutor, translateLast]);

  const toggleVoice = () => {
    if (voiceOn) { cancelSpeech(); setSpeaking(false); }
    setVoiceOn((v) => !v);
  };
  const replay = () => { if (lastTutor >= 0) say(msgs[lastTutor].content); };

  // ---- advanced feedback on the whole call ----
  const advanced = async () => {
    setAdv({ state: "loading" });
    try {
      const data = await api.call.advanced({ ...learner, tutor, messages: msgs.slice(-30) });
      setAdv({ state: "done", data });
    } catch (e) {
      setAdv({ state: "error", error: e instanceof Error ? e.message : "Couldn't get your feedback" });
    }
  };

  // ---- menu actions ----
  /** Runs `job` while the call is swapped; the old call is saved first. */
  const swap = async (job: () => Promise<void>) => {
    switching.current = true;
    try {
      await saveNow();
      await job();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      switching.current = false;
    }
  };

  const newCall = () => {
    setDialog(null);
    return swap(() => connect()); // the old call goes to the history
  };
  // a call where nothing was said has nothing to keep, so no question is asked
  const requestNewCall = () => { if (hasUser(msgs)) setDialog("confirm"); else newCall(); };

  const openHistory = (id: string) => {
    setDialog(null);
    return swap(async () => {
      const { session } = await api.call.open(id);
      resetCall();
      applySession(session);
    });
  };

  const changeTutor = (id: string) => {
    setDialog(null);
    if (id === tutor) return;
    tutorRef.current = id; setTutor(id); updatePrefs({ tutor: id });
    // before the learner has said anything the new tutor simply picks up; later the call goes on with the new tutor
    if (!hasUser(msgs)) connect();
  };

  const changeSettings = async (patch: { language?: string; nativeLanguage?: string; level?: string }) => {
    if (patch.language && patch.language !== progress.language) {
      // keep the call in the old language before switching; the effect above then starts a new call in the new one
      switching.current = true;
      try { await saveNow(); await updateSettings(patch); } catch (e) { switching.current = false; throw e; }
    } else {
      await updateSettings(patch);
    }
  };

  const close = () => { saveNow(); cancelSpeech(); stopMic(); router.push("/dashboard"); };

  const userCount = msgs.filter((m) => m.role === "user").length;
  const captionVisible = (captionOn || !voiceOn) && lastTutor >= 0;
  const status = !connected ? "Connecting…" : listening ? "Listening…" : busy ? `${tutor} is thinking…` : null;

  const feedback = userCount === 0 && !listening
    ? <FeedbackEmpty title="Get feedback on what you say" text="Tap the mic and speak. The AI checks each thing you say and shows you how to say it better." />
    : (
      <FeedbackList msgs={msgs} reviews={reviews} speaking={hearing} lang={lang} nativeLanguage={progress.nativeLanguage} live={listening ? heard || "Listening…" : null}
        onSpeak={(id, t) => { setHearing(id); speak(t, lang, SPEEDS[prefs.speed], () => setHearing((c) => (c === id ? null : c))); }}
        onRetry={(i) => review(i, msgs[i].content)} />
    );
  const advancedButton = (
    <button onClick={() => { setFeedbackOpen(false); advanced(); }} disabled={userCount === 0 || adv?.state === "loading"} className={`${QUIET_BTN} w-full`}>
      <Sparkles size={18} aria-hidden="true" /> Advanced feedback
    </button>
  );

return (
    <div className="mx-auto flex h-dvh max-w-[1400px] gap-4 bg-canvas p-2 text-ink sm:p-4">
      {/* the call */}
      <section className={`bubble tail-bl flex min-h-0 min-w-0 flex-1 flex-col ${toneOf("call")}`}>
        <header className="flex shrink-0 items-center gap-2 p-2.5 sm:gap-3 sm:p-4">
          <button onClick={close} aria-label="Close" className={ROUND_DARK}><X size={20} aria-hidden="true" /></button>
          <h1 className="min-w-0 flex-1 truncate font-display text-lg font-extrabold sm:text-xl">Call Mode</h1>
          <button onClick={() => setInfoOpen(true)} aria-label="About Call Mode" className={ROUND_DARK}><Info size={20} aria-hidden="true" /></button>
          <Drop dark label="More options" icon={<MoreVertical size={20} aria-hidden="true" />}>
            <MenuItem className="lg:hidden" icon={MessageSquareText} title="Message feedback" sub="How to say it better" onClick={() => setFeedbackOpen(true)} />
            <MenuItem icon={PhoneCall} title="Start a new call" sub="This one goes to your history" onClick={requestNewCall} />
            <MenuItem icon={History} title="See call history" sub="Open or delete earlier calls" onClick={() => setDialog("history")} />
            <MenuItem icon={UserRound} title="Change AI tutor" sub="Emma, Kai, Nina or Niko" onClick={() => setDialog("tutor")} />
            <MenuItem icon={Settings} title="Settings" sub="Language and voice speed" onClick={() => setDialog("settings")} />
            <ThemeMenuItem />
          </Drop>
        </header>

        <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 text-center">
          {loadError ? <div className="m-auto rounded-3xl bg-canvas p-5 text-ink"><LoadFailed text={loadError} onRetry={connect} onBack={close} /></div> : (
            <div className={`m-auto flex w-full flex-col items-center ${captionVisible ? "py-6" : "py-10"}`}>
              <div className={`relative ${captionVisible ? "h-20 w-20 sm:h-36 sm:w-36" : "h-40 w-40 sm:h-52 sm:w-52"} ${speaking ? "speaking" : ""}`}>
                <span aria-hidden="true" className="halo absolute inset-0">{[1, 2, 3].map((n) => <i key={n} style={{ "--n": n } as React.CSSProperties} />)}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tutorImg(tutor)} alt={tutor} className="relative h-full w-full rounded-full border-4 border-canvas bg-canvas object-cover" />
              </div>
              <p className={`font-display text-4xl font-extrabold leading-none sm:mt-14 sm:text-5xl ${captionVisible ? "mt-8" : "mt-14"}`}>{tutor}</p>
              <p className="mt-2 text-xl font-bold tabular-nums sm:mt-3">{fmt(seconds)}</p>
              <p className="mt-1 min-h-6 font-semibold" role="status">{status}</p>
              {captionVisible && (
                <div className="pop bubble tail-tl mt-5 w-full max-w-lg bg-canvas px-5 py-4 text-left leading-relaxed text-ink">
                  <p lang={lang} dir="auto" className="whitespace-pre-wrap text-lg font-medium">{msgs[lastTutor].content}</p>
                  {captionOn && <p className="mt-2 text-muted">{tr[lastTutor]?.text ?? "Translating…"}</p>}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 px-3 pb-4 sm:pb-6">
          {(noVoice || error) && (
            <div className="mx-auto mb-3 max-w-lg rounded-3xl bg-canvas p-3 [&>p]:m-0 [&>p+p]:mt-2">
              {noVoice && <NoVoice language={progress.language} />}
              <ErrorText text={error} />
            </div>
          )}
          <div className="mx-auto flex w-fit items-center gap-1 rounded-[2.5rem] bg-canvas py-3 pl-3 pr-4 text-ink sm:gap-2 sm:pl-5">
            <Control icon={Speech} name="Voice" on={voiceOn} onClick={toggleVoice} label={voiceOn ? `Turn off ${tutor}'s voice` : `Turn on ${tutor}'s voice`} />
            <Control icon={Languages} name="Translate" on={captionOn} disabled={!connected} onClick={() => setCaptionOn((v) => !v)} label={`Show ${tutor}'s words with a translation`} />
            <Control icon={RotateCw} name="Replay" disabled={lastTutor < 0} onClick={replay} label={`Hear ${tutor}'s last line again`} />
            <span className="w-1 sm:w-2" />
            <MicButton state={listening ? "listening" : "idle"} disabled={(busy || !connected) && !listening} label={listening ? "Stop recording" : "Speak"} onClick={listen} />
          </div>
        </div>
      </section>

      {/* what the learner said, with corrections (a pop-up below lg) */}
      <aside aria-label="Message feedback" className="bubble tail-tr hidden min-h-0 w-[22rem] shrink-0 flex-col overflow-hidden bg-surface lg:flex xl:w-[25rem]">
        {feedback}
        <div className="shrink-0 p-3">{advancedButton}</div>
      </aside>

      {dialog === "history" && (
        <HistoryDialog what="call" load={() => api.call.history().then((r) => r.calls)} remove={api.call.remove} detail={(c) => fmt(c.seconds)}
          onOpen={openHistory} onNew={() => { setDialog(null); requestNewCall(); }} onClose={() => setDialog(null)} />
      )}
      {dialog === "tutor" && <TutorPicker what="call" current={tutor} onSave={changeTutor} onClose={() => setDialog(null)} />}
      {dialog === "confirm" && <ConfirmNew what="call" onYes={newCall} onCancel={() => setDialog(null)} />}
      {dialog === "settings" && <TalkSettings progress={progress} speed={prefs.speed} onSpeed={(speed) => updatePrefs({ speed })} onSettings={changeSettings} onClose={() => setDialog(null)} />}
      {infoOpen && (
        <Modal label="About Call Mode" onClose={() => setInfoOpen(false)}>
          <h2 className="pr-10 text-2xl font-extrabold">Call Mode</h2>
          <p className="mt-3 leading-relaxed">An audio-only phone call with {tutor}, your {progress.language} teacher. Tap the mic, say something, tap it again (or just pause) and {tutor} answers out loud.</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-muted">
            <li>The feedback panel shows what you said, with a correction when it can be better.</li>
            <li>Translate shows {tutor}&apos;s words and their {progress.nativeLanguage} translation.</li>
            <li>Replay plays {tutor}&apos;s last line again. Voice speed is in Settings, in the menu.</li>
            <li>The menu also starts a new call, shows your call history and changes your AI tutor.</li>
            <li>Speech recognition works in Chrome and Edge.</li>
          </ul>
          <p className="mt-4 text-sm text-muted">{progress.language}, {progress.level}. Feedback in {progress.nativeLanguage}.</p>
        </Modal>
      )}
      {feedbackOpen && (
        <Modal label="Message feedback" onClose={() => setFeedbackOpen(false)} wide>
          <h2 className="pr-10 text-2xl font-extrabold">Message feedback</h2>
          <div className="-mx-3 my-2 flex max-h-[60vh] flex-col">{feedback}</div>
          {advancedButton}
        </Modal>
      )}
      {adv && (
        <Modal label="Advanced feedback" onClose={() => setAdv(null)} wide>
          <h2 className="pr-10 text-2xl font-extrabold">Advanced feedback</h2>
          <AdvancedBody adv={adv} lang={lang} onRetry={advanced} />
        </Modal>
      )}
    </div>
  );
}

/** The review of the whole call: what went well, what to fix, what to practise next. */
function AdvancedBody({ adv, lang, onRetry }: { adv: Adv; lang: string; onRetry: () => void }) {
  if (adv.state === "loading") return <div className="flex py-12"><Preparing text="Reviewing your call…" /></div>;
  if (adv.state === "error") return <div className="mt-3"><ErrorText text={adv.error} /><button onClick={onRetry} className={`${MAIN_BTN} mt-5`}>Try again</button></div>;
  const d = adv.data;
  const h = "mt-6 text-lg font-extrabold";
  return (
    <>
      <p className="mt-3 leading-relaxed">{d.summary}</p>
      {d.strengths.length > 0 && (
        <div className="bubble tail-tl mt-5 bg-mint p-5 text-night">
          <h3 className="text-lg font-extrabold">What went well</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 font-medium leading-relaxed">{d.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}
      {d.mistakes.length > 0 && (
        <>
          <h3 className={h}>To fix</h3>
          <ul className="mt-3 space-y-3">
            {d.mistakes.map((m, i) => (
              <li key={i} className="rounded-3xl rounded-tl-[0.3rem] bg-surface-2 p-4">
                <p lang={lang} dir="auto" className="text-muted line-through decoration-danger decoration-2">{m.original}</p>
                <p lang={lang} dir="auto" className="mt-1 text-lg font-bold leading-snug text-mint-deep">{m.corrected}</p>
                {m.explanation && <p className="mt-2 leading-relaxed">{m.explanation}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
      {d.tips.length > 0 && (
        <>
          <h3 className={h}>Practise next</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">{d.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </>
      )}
    </>
  );
}
