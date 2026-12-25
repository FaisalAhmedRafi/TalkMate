"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Cover, ModeIntro } from "@/components/mode/ModeShell";
import { DARK_BTN } from "@/components/mode/parts";
import { useSentence } from "@/components/sentence/SentenceProvider";
import { sessionKey, useSkillId } from "@/lib/sentence";

// Page 1: one skill, with a Start button.
export default function SentenceSkillPage() {
  const skillId = useSkillId();
  const router = useRouter();
  const { units, unitsError, progress } = useSentence();
  const skill = units?.units.flatMap((u) => u.skills).find((k) => k.id === skillId);

  useEffect(() => {
    if (units && !skill) router.replace("/sentence"); // unknown skill id
  }, [units, skill, router]);

  const start = () => {
    // Start always begins at the first sentence; the server gives another set after each finished session
    try { sessionStorage.removeItem(sessionKey(skillId, progress.language, progress.level, progress.nativeLanguage)); } catch {}
    router.push(`/sentence/${skillId}/practice`);
  };

  return (
    <ModeIntro mode="sentence" progress={progress} id={skillId} backLabel="All sentences" title={skill?.title} error={unitsError}
      picture={skill && <Cover src={skill.cover} seed={skill.id} title={skill.title} mode="sentence" eager size={72} />}
      facts={skill && [progress.language, progress.level, "5 sentences", ...(skill.attempts > 0 ? [`Best ${skill.bestScore.toFixed(1)} of 5`] : [])]}
      actions={<button onClick={start} className={`${DARK_BTN} w-full sm:w-auto sm:px-12`}>Start</button>}>
      <p>{skill?.description}</p>
      <p className="mt-2">Hear each sentence, then read it out loud. Translations are in {progress.nativeLanguage}.</p>
    </ModeIntro>
  );
}
