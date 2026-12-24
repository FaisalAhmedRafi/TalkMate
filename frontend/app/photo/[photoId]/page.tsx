"use client";
import { ViewTransition, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorText } from "@/components/Modal";
import { Stars } from "@/components/PronunciationReview";
import { TONE } from "@/components/marketing/tones";
import { Composer } from "@/components/mode/Composer";
import { toneOf } from "@/components/mode/ModeShell";
import { Stage } from "@/components/mode/Stage";
import { HearButton, MAIN_BTN, NoListening, Preparing, QUIET_BTN } from "@/components/mode/parts";
import { usePhoto } from "@/components/photo/PhotoProvider";
import { api, type PhotoJudgement } from "@/lib/api";
import { SPEECH_LANG } from "@/lib/modes";
import { nextPhotoId, imageToDataUrl, usePhotoId } from "@/lib/photo";
import { PASS_SCORE } from "@/lib/sentence";
import { cancelSpeech, createRecognition, speak, supportsSpeechRecognition } from "@/lib/speech";

type Judged = { result: PhotoJudgement; passed: boolean; bestScore: number; description: string };

// One photo: the learner sees the picture, writes (or dictates) a description, and the AI judges it.
export default function PhotoPage() {
  const photoId = usePhotoId();
  const router = useRouter();
  const { progress, units, reloadUnits, setProgress } = usePhoto();
  const learner = { targetLanguage: progress.language, nativeLanguage: progress.nativeLanguage, level: progress.level };
  const lang = SPEECH_LANG[progress.language] ?? "en-US";
  const photo = units?.units.flatMap((u) => u.photos).find((p) => p.id === photoId);
  const next = nextPhotoId(units, photoId);

  const [text, setText] = useState("");
  const [judged, setJudged] = useState<Judged | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [canListen, setCanListen] = useState(true);
  const recRef = useRef<any>(null);

  useEffect(() => setCanListen(supportsSpeechRecognition()), []);
  // a new photo (Next photo) starts clean
  useEffect(() => {
    setText(""); setJudged(null); setError(null); setImgFailed(false);
    recRef.current?.abort?.(); cancelSpeech();
  }, [photoId]);
  useEffect(() => () => { recRef.current?.abort?.(); cancelSpeech(); }, []);

  const close = () => router.push("/photo");
  const hear = () => { if (!judged) return; setSpeaking(true); speak(judged.result.better, lang, 0.95, () => setSpeaking(false)); };

  const toggleMic = () => {
    if (listening) return recRef.current?.stop();
    const rec = createRecognition(lang);
    if (!rec) return setError("Speech recognition isn't supported in this browser. Please use Chrome or Edge.");
    setError(null);
    const base = text.trim();
    rec.onresult = (e: any) => {
      let t = "";
      for (let k = 0; k < e.results.length; k++) t += e.results[k][0].transcript + " ";
      setText((base ? base + " " : "") + t.trim());
    };
    rec.onerror = (e: any) => {
      if (e.error === "aborted" || e.error === "no-speech") return;
      setError(e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "Microphone access was blocked. Allow it in the browser and try again."
        : "Couldn't hear you. Please try again.");
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const submit = async () => {
    const description = text.trim();
    if (!photo || description.length < 2 || busy) return;
    recRef.current?.abort?.();
    setBusy(true); setError(null);
    try {
      const image = await imageToDataUrl(photo.image);
      const r = await api.photos.judge({ ...learner, photoId, image, description });
      setJudged({ result: r.result, passed: r.passed, bestScore: r.bestScore, description });
      setProgress(r.progress);
      reloadUnits();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const res = judged?.result;
  const card = "rounded-3xl bg-surface p-5 sm:p-6";

return (
    <Stage mode="photo" title="Photo Mode" onClose={close} wide>
      {!units ? <Preparing text="Loading…" /> : !photo ? (
        <div className="m-auto text-center">
          <ErrorText text="That photo doesn't exist." />
          <button onClick={close} className={`${MAIN_BTN} mt-5`}>Back to photos</button>
        </div>
      ) : (
        // before judging: the picture and the text box; after it: the learner's input on the left, the AI's output on the right
        <div className={judged ? "grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : "flex flex-1 flex-col"}>
          <div className={judged ? "lg:sticky lg:top-24" : "my-auto text-center"}>
            {!judged && <h2 className="mb-4 font-display text-2xl font-extrabold leading-tight sm:text-4xl">What do you see?</h2>}
            {imgFailed ? (
              <p className="bubble tail-bl bg-surface px-6 py-16 text-center text-muted">The picture is missing. Add it as <code>frontend/public{photo.image}</code>.</p>
            ) : (
              <ViewTransition name={`photo-${photoId}`} share="morph" default="none">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.image} alt="Photo to describe" onError={() => setImgFailed(true)} className={`bubble tail-bl max-w-full ${judged ? "max-h-[26rem] w-full object-cover" : "mx-auto max-h-[54dvh] w-auto"}`} />
              </ViewTransition>
            )}
            {judged && (
              <div className={`pop bubble tail-tr mt-3 p-5 ${toneOf("photo")}`}>
                <h2 className="text-sm font-semibold">Your description</h2>
                <p lang={lang} dir="auto" className="mt-1 whitespace-pre-wrap break-words text-lg font-medium leading-relaxed">{judged.description}</p>
              </div>
            )}
          </div>

          {res && judged ? (
            <section aria-label="AI feedback" className="space-y-3">
              <div className={`pop bubble tail-tl p-6 sm:p-8 ${TONE[judged.passed ? "mint" : "sun"]}`}>
                <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">{judged.passed ? "Photo completed" : "Keep practising"}</h2>
                <p className="mt-3 flex flex-wrap items-center gap-3">
                  <Stars n={res.score} size={30} on="fill-canvas text-canvas" off="fill-canvas/20 text-canvas/20" />
                  {!judged.passed && <span className="font-semibold">You need {PASS_SCORE} of 5.</span>}
                </p>
                <p className="mt-4 font-medium leading-relaxed">{res.summary}</p>
              </div>

              {res.better && (
                <div className={card}>
                  <h3 className="text-lg font-extrabold">Better version</h3>
                  <p lang={lang} dir="auto" className="mt-2 text-lg font-medium leading-relaxed">{res.better}</p>
                  {res.betterTranslation && <p className="mt-1 text-muted">{res.betterTranslation}</p>}
                  <HearButton speaking={speaking} onClick={hear} className="mt-4 bg-surface-3 text-ink hover:bg-line/20">Listen</HearButton>
                </div>
              )}
              {res.corrections.length > 0 && (
                <div className={card}>
                  <h3 className="text-lg font-extrabold">Corrections</h3>
                  <ul className="mt-3 space-y-5">
                    {res.corrections.map((c, i) => (
                      <li key={i}>
                        {c.original && <p lang={lang} dir="auto" className="text-muted line-through decoration-danger decoration-2">{c.original}</p>}
                        <p lang={lang} dir="auto" className="mt-1.5 w-fit rounded-2xl rounded-bl-[0.3rem] bg-mint px-4 py-2.5 font-bold leading-snug text-canvas">{c.corrected}</p>
                        {c.explanation && <p className="mt-2 leading-relaxed">{c.explanation}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {res.words.length > 0 && (
                <div className={card}>
                  <h3 className="text-lg font-extrabold">New words</h3>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {res.words.map((w, i) => (
                      <li key={i} className="rounded-2xl rounded-bl-[0.3rem] bg-surface-3 px-4 py-2"><span lang={lang} className="font-bold">{w.word}</span>{w.translation && <span className="block text-sm text-muted">{w.translation}</span>}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2 [&>*]:flex-1">
                <button onClick={() => { setJudged(null); setError(null); }} className={QUIET_BTN}>Try again</button>
                <button onClick={close} className={QUIET_BTN}>Back to photos</button>
                {next && <button onClick={() => router.push(`/photo/${next}`)} className={MAIN_BTN}>Next photo</button>}
              </div>
            </section>
          ) : (
            <div className="sticky bottom-0 mx-auto w-full max-w-3xl bg-canvas pb-1 pt-5">
              {!canListen && <NoListening />}
              {error && <div className="mb-3 [&>p]:mt-0"><ErrorText text={error} /></div>}
              <Composer value={text} onChange={setText} onSend={submit} label={`Describe the photo in ${progress.language}`} placeholder={`Describe it in ${progress.language}`} lang={lang}
                maxLength={1000} disabled={busy} busy={busy} listening={listening} onMic={toggleMic} canListen={canListen} micAlways />
              <p role="status" className="min-h-6 pt-2 text-center text-sm text-muted">{busy ? "Reading your description…" : ""}</p>
            </div>
          )}
        </div>
      )}
    </Stage>
  );
}
