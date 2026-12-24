"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { History, MessageCirclePlus, Settings, UserRound } from "lucide-react";
import type { Review } from "@/components/mode/Feedback";
import { MenuItem, TalkScreen, type Tr } from "@/components/mode/TalkScreen";
import { useChat } from "@/components/chat/ChatProvider";
import { ConfirmNew, HistoryDialog, TalkSettings, TutorPicker } from "@/components/mode/Dialogs";
import { Switch } from "@/components/mode/parts";
import { api, type ChatSaved, type Msg, type RoleplayFeedback } from "@/lib/api";
import { DEFAULT_PREFS, SPEEDS, loadChatPrefs, saveChatPrefs, tutorImg, type ChatPrefs } from "@/lib/chat";
import { SPEECH_LANG } from "@/lib/modes";
import { cancelSpeech, createRecognition, hasVoiceFor, speak } from "@/lib/speech";

type Dialog = null | "history" | "tutor" | "confirm" | "settings";

const hasUser = (m: Msg[]) => m.some((x) => x.role === "user");

// Chat mode: free conversation with an AI tutor; the right panel reviews each of the learner's messages.
export default function ChatPage() {
  const router = useRouter();
  const { progress, updateSettings } = useChat();
  const learner = { targetLanguage: progress.language, nativeLanguage: progress.nativeLanguage, level: progress.level };
  const lang = SPEECH_LANG[progress.language] ?? "en-US";

  const [tutor, setTutor] = useState(DEFAULT_PREFS.tutor);
  const [prefs, setPrefs] = useState<ChatPrefs>(DEFAULT_PREFS);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [reviews, setReviews] = useState<Record<number, Review>>({});
  const [tr, setTr] = useState<Record<number, Tr>>({});
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [listening, setListening] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState<string | null>(null); // "m<i>" for a bubble, "r<i>" for a corrected line
  const [noVoice, setNoVoice] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);

  // refs: the latest values for code that runs later (callbacks after a request, speech and mic events)
  const learnerRef = useRef(learner); learnerRef.current = learner;
  const prefsRef = useRef(prefs); prefsRef.current = prefs;
  const tutorRef = useRef(tutor); tutorRef.current = tutor;
  const snap = useRef({ msgs, reviews, tr, tutor }); snap.current = { msgs, reviews, tr, tutor };
  const switching = useRef(false); // true while the chat is being swapped, so a delayed save cannot write the old chat into the new one
  const sugVersion = useRef(0);
  const audioToken = useRef(0);
  const loadedLang = useRef<string | null>(null);
  const recRef = useRef<any>(null);

  const updatePrefs = (patch: Partial<ChatPrefs>) => setPrefs((p) => { const n = { ...p, ...patch }; saveChatPrefs(n); return n; });

  // ---- audio ----
  const stopAudio = useCallback(() => { audioToken.current++; cancelSpeech(); setSpeaking(null); }, []);
  const speakText = useCallback((id: string, t: string, after?: () => void) => {
    const tok = ++audioToken.current;
    setSpeaking(id);
    speak(t, lang, SPEEDS[prefsRef.current.speed], () => {
      setSpeaking((c) => (c === id ? null : c));
      if (after && audioToken.current === tok) after(); // not when the audio was cut off by something else
    });
  }, [lang]);

  // ---- suggestion bar ----
  const fetchSuggestions = useCallback((history: Msg[]) => {
    const v = ++sugVersion.current;
    setSuggestions([]);
    if (!prefsRef.current.suggestions) return;
    api.chat.suggestions({ ...learnerRef.current, tutor: tutorRef.current, messages: history.slice(-10) })
      .then((r) => { if (sugVersion.current === v) setSuggestions(r.suggestions); })
      .catch(() => {}); // no suggestions is fine
  }, []);

  // ---- microphone ----
  const sendRef = useRef<(t: string) => void>(() => {});
  const listen = () => {
    if (listening) return recRef.current?.stop();
    const rec = createRecognition(lang);
    if (!rec) return setError("Speech recognition isn't supported in this browser. Use Chrome or Edge, or type instead.");
    stopAudio(); setError(null);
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
  const listenRef = useRef(listen); listenRef.current = listen;

  /** After a tutor message: read it aloud (speaker on) and/or open the microphone (Auto microphone activation). */
  const afterTutor = useCallback((i: number, content: string) => {
    const auto = prefsRef.current.autoMic ? () => listenRef.current() : undefined;
    if (prefsRef.current.autoplay) speakText(`m${i}`, content, auto);
    else auto?.();
  }, [speakText]);

  // ---- loading / starting chats ----
  const resetChat = useCallback(() => {
    sugVersion.current++;
    stopAudio();
    recRef.current?.abort?.();
    setMsgs([]); setReviews({}); setTr({}); setSuggestions([]); setText(""); setError(null); setLoadError(null);
  }, [stopAudio]);

  const applySession = useCallback((s: ChatSaved) => {
    tutorRef.current = s.tutor; setTutor(s.tutor);
    setMsgs(s.messages);
    setReviews(Object.fromEntries(Object.entries(s.reviews).map(([k, data]) => [Number(k), { state: "done" as const, data }])));
    setTr(Object.fromEntries(Object.entries(s.translations).map(([k, t]) => [Number(k), { text: t, open: false }])));
    if (s.messages[s.messages.length - 1]?.role === "assistant") fetchSuggestions(s.messages);
  }, [fetchSuggestions]);

  /** A new chat: the tutor greets the learner. */
  const begin = useCallback(async () => {
    const { opening } = await api.chat.start({ ...learnerRef.current, tutor: tutorRef.current });
    const first: Msg[] = [{ role: "assistant", content: opening }];
    setMsgs(first);
    fetchSuggestions(first);
    setTimeout(() => afterTutor(0, opening), 450);
  }, [fetchSuggestions, afterTutor]);

  /** Continue the open chat, otherwise start a new one. */
  const load = useCallback(async () => {
    setLoading(true); resetChat();
    try {
      const { session } = await api.chat.session().catch(() => ({ session: null }));
      if (session) applySession(session);
      else await begin();
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't start the chat");
    } finally {
      setLoading(false);
    }
  }, [resetChat, applySession, begin]);

  // first visit, and again whenever the target language changes (chats are kept per language)
  useEffect(() => {
    if (loadedLang.current === null) {
      const p = loadChatPrefs();
      prefsRef.current = p; tutorRef.current = p.tutor; setPrefs(p); setTutor(p.tutor);
    }
    if (loadedLang.current === progress.language) return;
    loadedLang.current = progress.language;
    load();
  }, [progress.language, load]);

  /** Saves the open chat now (the learner's first message creates it on the server). */
  const saveNow = useCallback(async () => {
    const s = snap.current;
    if (!hasUser(s.msgs)) return;
    const rv: Record<string, RoleplayFeedback> = {};
    for (const [k, r] of Object.entries(s.reviews)) if (r.state === "done") rv[k] = r.data;
    const tv: Record<string, string> = {};
    for (const [k, v] of Object.entries(s.tr)) if (v.text) tv[k] = v.text; // lookups still running are left out
    await api.chat.save({ tutor: s.tutor, messages: s.msgs, reviews: rv, translations: tv }).catch(() => {}); // best effort
  }, []);

  // save after every change (not while the tutor is answering, so a half turn is never stored)
  useEffect(() => {
    if (loading || busy || !hasUser(msgs)) return;
    const t = setTimeout(() => { if (!switching.current) saveNow(); }, 800);
    return () => clearTimeout(t);
  }, [loading, busy, msgs, reviews, tr, tutor, saveNow]);

  // suggestion bar switched on or off in Settings
  useEffect(() => {
    if (!prefs.suggestions) { sugVersion.current++; setSuggestions([]); return; }
    const last = snap.current.msgs[snap.current.msgs.length - 1];
    if (last?.role === "assistant" && !loading) fetchSuggestions(snap.current.msgs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.suggestions]);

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
      const data = await api.chat.feedback({ ...learnerRef.current, message });
      setReviews((r) => ({ ...r, [i]: { state: "done", data } }));
    } catch (e) {
      setReviews((r) => ({ ...r, [i]: { state: "error", error: e instanceof Error ? e.message : "Couldn't check this message" } }));
    }
  }, []);

  // ---- sending ----
  const send = async (raw: string) => {
    const t = raw.trim();
    if (!t || busy || loading || msgs.length === 0) return;
    stopAudio();
    const i = msgs.length; // index of the learner's new message
    const next: Msg[] = [...msgs, { role: "user", content: t }];
    setMsgs(next); setText(""); setBusy(true); setError(null);
    sugVersion.current++; setSuggestions([]);
    review(i, t); // the tutor's answer and the review run in parallel
    try {
      const { reply } = await api.chat.reply({ ...learner, tutor, messages: next.slice(-20) });
      const all: Msg[] = [...next, { role: "assistant", content: reply }];
      setMsgs(all);
      fetchSuggestions(all);
      afterTutor(i + 1, reply);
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
  sendRef.current = send;

  // ---- translate button on the tutor's bubbles ----
  const toggleTranslate = async (i: number) => {
    const cur = tr[i];
    if (cur?.loading) return;
    if (cur?.text) return setTr((t) => ({ ...t, [i]: { ...cur, open: !cur.open } }));
    setTr((t) => ({ ...t, [i]: { loading: true, open: true } }));
    try {
      const { translation } = await api.chat.translate({ ...learner, text: msgs[i].content });
      setTr((t) => ({ ...t, [i]: { text: translation, open: true } }));
    } catch (e) {
      setTr((t) => { const n = { ...t }; delete n[i]; return n; });
      setError(e instanceof Error ? e.message : "Couldn't translate this message");
    }
  };

  // ---- menu actions ----
  /** Runs `job` while the chat is swapped; the old chat is saved first. */
  const swap = async (job: () => Promise<void>) => {
    switching.current = true;
    try {
      await saveNow();
      await job();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setLoading(false);
    } finally {
      switching.current = false;
    }
  };

  const newChat = () => {
    setDialog(null);
    return swap(async () => {
      if (hasUser(snap.current.msgs)) await api.chat.archive(); // the old chat goes to the history
      setLoading(true); resetChat();
      try { await begin(); } catch (e) { setLoadError(e instanceof Error ? e.message : "Couldn't start the chat"); }
      setLoading(false);
    });
  };
  // a chat with only the greeting has nothing to keep, so no question is asked
  const requestNewChat = () => { if (hasUser(msgs)) setDialog("confirm"); else newChat(); };

  const openHistory = (id: string) => {
    setDialog(null);
    return swap(async () => {
      const { session } = await api.chat.open(id);
      setLoading(true); resetChat();
      applySession(session);
      setLoading(false);
    });
  };

  const changeTutor = (id: string) => {
    setDialog(null);
    if (id === tutor) return;
    tutorRef.current = id; setTutor(id); updatePrefs({ tutor: id });
    // before the learner has written anything the new tutor simply says hello; later the chat goes on with the new tutor
    if (!hasUser(msgs)) {
      setLoading(true); resetChat();
      begin().catch((e) => setLoadError(e instanceof Error ? e.message : "Couldn't start the chat")).finally(() => setLoading(false));
    }
  };

  const changeSettings = async (patch: { language?: string; nativeLanguage?: string; level?: string }) => {
    if (patch.language && patch.language !== progress.language) {
      // keep the chat in the old language before switching
      switching.current = true;
      try { await saveNow(); await updateSettings(patch); } finally { switching.current = false; }
    } else {
      await updateSettings(patch);
    }
  };

  const close = () => { cancelSpeech(); router.push("/dashboard"); };

  const lastIsTutor = msgs[msgs.length - 1]?.role === "assistant";

return (
    <>
      <TalkScreen mode="chat" title="Chat" name={tutor}
        // eslint-disable-next-line @next/next/no-img-element
        avatar={<img src={tutorImg(tutor)} alt="" className="h-full w-full object-cover" />}
        onClose={close} sound={prefs.autoplay} onSound={() => { updatePrefs({ autoplay: !prefs.autoplay }); stopAudio(); }}
        menu={(
          <>
            <MenuItem icon={MessageCirclePlus} title="Start a new chat" sub="This one goes to your history" onClick={requestNewChat} />
            <MenuItem icon={History} title="See chat history" sub="Open or delete earlier chats" onClick={() => setDialog("history")} />
            <MenuItem icon={UserRound} title="Change AI tutor" sub="Emma, Kai, Nina or Niko" onClick={() => setDialog("tutor")} />
            <MenuItem icon={Settings} title="Settings" sub="Language, suggestions and voice" onClick={() => setDialog("settings")} />
          </>
        )}
        loading={loading ? `${tutor} is getting ready…` : null} loadError={loadError} onReload={load}
        msgs={msgs} reviews={reviews} tr={tr} speaking={speaking} lang={lang} language={progress.language} nativeLanguage={progress.nativeLanguage} noVoice={noVoice}
        onSpeak={(id, t) => speakText(id, t)} onTranslate={toggleTranslate} onRetryReview={(i) => review(i, msgs[i].content)}
        busy={busy} error={error} text={text} onText={setText} onSend={send} listening={listening} onListen={listen}
        suggestions={!loading && !busy && !loadError && lastIsTutor && prefs.suggestions ? suggestions : []} />

      {dialog === "history" && (
        <HistoryDialog what="chat" load={() => api.chat.history().then((r) => r.chats)} remove={api.chat.remove} detail={(c) => `${c.count} ${c.count === 1 ? "message" : "messages"}`}
          onOpen={openHistory} onNew={() => { setDialog(null); requestNewChat(); }} onClose={() => setDialog(null)} />
      )}
      {dialog === "tutor" && <TutorPicker what="chat" current={tutor} onSave={changeTutor} onClose={() => setDialog(null)} />}
      {dialog === "confirm" && <ConfirmNew what="chat" onYes={newChat} onCancel={() => setDialog(null)} />}
      {dialog === "settings" && (
        <TalkSettings progress={progress} speed={prefs.speed} onSpeed={(speed) => updatePrefs({ speed })} onSettings={changeSettings} onClose={() => setDialog(null)}>
          <div className="rounded-3xl bg-surface-2 p-2">
            <Switch label="Show suggested replies" on={prefs.suggestions} onChange={(suggestions) => updatePrefs({ suggestions })} />
            <Switch label="Open the microphone after each reply" on={prefs.autoMic} onChange={(autoMic) => updatePrefs({ autoMic })} />
          </div>
        </TalkSettings>
      )}
    </>
  );
}
