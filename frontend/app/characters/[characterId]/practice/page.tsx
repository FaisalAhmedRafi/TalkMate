"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, RotateCcw } from "lucide-react";
import { Switch } from "@/components/mode/parts";
import { MenuItem, TalkScreen, type Tr } from "@/components/mode/TalkScreen";
import type { Review } from "@/components/mode/Feedback";
import { useCharacters } from "@/components/characters/CharactersProvider";
import { CharacterPortrait } from "@/components/characters/CharacterPortrait";
import { api, type CharacterFeedback, type CharacterStart, type Msg } from "@/lib/api";
import { useCharacterId } from "@/lib/characters";
import { loadPrefs, savePrefs, type SentencePrefs } from "@/lib/sentence";
import { SPEECH_LANG } from "@/lib/modes";
import { cancelSpeech, createRecognition, hasVoiceFor, speak } from "@/lib/speech";


// Step 3: the conversation. The character talks in the language being learned; the right panel reviews each of the learner's messages.
export default function CharacterPracticePage() {
  const characterId = useCharacterId();
  const router = useRouter();
  const { progress, list } = useCharacters();
  const info = list?.characters.find((c) => c.id === characterId); // for the header while the first message is still loading
  const learner = { targetLanguage: progress.language, nativeLanguage: progress.nativeLanguage, level: progress.level };
  const lang = SPEECH_LANG[progress.language] ?? "en-US";

  const [intro, setIntro] = useState<CharacterStart | null>(null);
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

  // an unknown character id (the grid is loaded by the provider) goes back to the grid
  useEffect(() => {
    if (list && !info) router.replace("/characters");
  }, [list, info, router]);

  const speakText = useCallback((id: string, t: string) => {
    setSpeaking(id);
    speak(t, lang, prefs.slow ? 0.6 : 0.95, () => setSpeaking((c) => (c === id ? null : c)));
  }, [lang, prefs.slow]);
  const speakRef = useRef(speakText);
  speakRef.current = speakText;
  const autoplayRef = useRef(prefs.autoplay);
  autoplayRef.current = prefs.autoplay;

  // ---- load: continue the saved conversation, otherwise ask the character to open a new one (fresh = throw the saved one away) ----
  const load = useCallback(async (fresh = false) => {
    if (!characterId) return;
    setLoadError(null); setIntro(null); setMsgs([]); setReviews({}); setTr({}); setError(null); setText("");
    try {
      if (fresh) {
        await api.characters.clear(characterId).catch(() => {}); // if this fails, the first save overwrites the old conversation anyway
      } else {
        const { session } = await api.characters.session(characterId).catch(() => ({ session: null }));
        if (session) {
          setIntro(session.intro); setMsgs(session.messages);
          setReviews(Object.fromEntries(Object.entries(session.reviews).map(([k, data]) => [Number(k), { state: "done" as const, data }])));
          setTr(Object.fromEntries(Object.entries(session.translations).map(([k, text]) => [Number(k), { text, open: false }])));
          return;
        }
      }
      const s = await api.characters.start(characterId, learner);
      setIntro(s); setMsgs([{ role: "assistant", content: s.opening }]);
      if (autoplayRef.current) setTimeout(() => speakRef.current("m0", s.opening), 450);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't start the conversation");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characterId, progress.language, progress.level, progress.nativeLanguage]);

  useEffect(() => {
    if (!characterId || started.current) return;
    started.current = true;
    setPrefs(loadPrefs());
    // ?restart=1 (the intro page's "Start over") is removed at once, so a refresh continues instead of restarting
    const restart = new URLSearchParams(window.location.search).get("restart") === "1";
    if (restart) window.history.replaceState(null, "", window.location.pathname);
    load(restart);
  }, [characterId, load]);

  // save the conversation on the server after every change (not while the character is answering, so a half turn is never stored);
  // lookups that are still running are left out, they would stay "loading" forever
  useEffect(() => {
    if (!intro || busy || !msgs.some((m) => m.role === "user")) return;
    const t = setTimeout(() => {
      const rv: Record<string, CharacterFeedback> = {};
      for (const [k, r] of Object.entries(reviews)) if (r.state === "done") rv[k] = r.data;
      const tv: Record<string, string> = {};
      for (const [k, v] of Object.entries(tr)) if (v.text) tv[k] = v.text;
      api.characters.save({ characterId, messages: msgs, reviews: rv, translations: tv }).catch(() => {}); // best effort, like Word Mode
    }, 800);
    return () => clearTimeout(t);
  }, [intro, busy, msgs, reviews, tr, characterId]);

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
      const data = await api.characters.feedback({ ...learner, message });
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
    review(i, t); // the teacher's answer and the review run in parallel
    try {
      const { reply } = await api.characters.reply({ ...learner, characterId, messages: next.slice(-20) });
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

  // ---- translate button on the teacher's bubbles ----
  const toggleTranslate = async (i: number) => {
    const cur = tr[i];
    if (cur?.loading) return;
    if (cur?.text) return setTr((t) => ({ ...t, [i]: { ...cur, open: !cur.open } }));
    setTr((t) => ({ ...t, [i]: { loading: true, open: true } }));
    try {
      const { translation } = await api.characters.translate({ ...learner, text: msgs[i].content });
      setTr((t) => ({ ...t, [i]: { text: translation, open: true } }));
    } catch (e) {
      setTr((t) => { const n = { ...t }; delete n[i]; return n; });
      setError(e instanceof Error ? e.message : "Couldn't translate this message");
    }
  };

  const restart = () => {
    if (msgs.length > 1 && !window.confirm(`Start over with ${name}? The conversation so far will be cleared.`)) return;
    cancelSpeech(); setSpeaking(null);
    load(true);
  };
  const close = () => { cancelSpeech(); router.push(`/characters/${characterId}`); };

  const name = intro?.name ?? info?.name ?? "…";
  const portrait = intro ?? info;

return (
    <TalkScreen mode="characters" title="Characters" name={name}
      avatar={portrait && <CharacterPortrait id={characterId} emoji={portrait.emoji} hue={portrait.hue} cover={info?.cover} emojiClass="text-lg !pt-0" />}
      onClose={close} sound={prefs.autoplay} onSound={() => { updatePrefs({ autoplay: !prefs.autoplay }); cancelSpeech(); setSpeaking(null); }}
      menu={(
        <>
          <Switch label="Slow speech" on={prefs.slow} onChange={(slow) => updatePrefs({ slow })} />
          <MenuItem icon={RotateCcw} title="Restart conversation" onClick={restart} disabled={!intro} />
          <MenuItem icon={LayoutGrid} title="Change character" onClick={close} />
        </>
      )}
      info={{ label: `About ${name}`, body: (
        <>
          <h2 className="pr-10 text-2xl font-extrabold">{name}</h2>
          <p className="mt-3 leading-relaxed">{intro?.about ?? info?.about}</p>
          <p className="mt-4 text-sm text-muted">{name} is an AI playing this role, so the stories and opinions are made up for practice.</p>
          <p className="mt-4 text-sm text-muted">{progress.language}, {progress.level}. Feedback in {progress.nativeLanguage}.</p>
        </>
      ) }}
      loading={intro ? null : `${name} is getting ready…`} loadError={loadError} onReload={() => load()}
      msgs={msgs} reviews={reviews} tr={tr} speaking={speaking} lang={lang} language={progress.language} nativeLanguage={progress.nativeLanguage} noVoice={noVoice}
      onSpeak={speakText} onTranslate={toggleTranslate} onRetryReview={(i) => review(i, msgs[i].content)}
      busy={busy} error={error} text={text} onText={setText} onSend={send} listening={listening} onListen={listen} />
  );
}
