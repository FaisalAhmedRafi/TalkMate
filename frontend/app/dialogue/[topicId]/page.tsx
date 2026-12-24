"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDialogue } from "@/components/dialogue/DialogueProvider";
import { Cover, ModeIntro } from "@/components/mode/ModeShell";
import { DARK_BTN } from "@/components/mode/parts";
import { dialogueKey, useDialogueId } from "@/lib/dialogue";

// Step 2: the picture of the chosen topic, a short description and Start.
export default function DialogueTopicPage() {
  const topicId = useDialogueId();
  const router = useRouter();
  const { topics, topicsError, progress } = useDialogue();
  const topic = topics?.topics.find((t) => t.id === topicId);

  useEffect(() => {
    if (topics && !topic) router.replace("/dialogue"); // unknown topic id
  }, [topics, topic, router]);

  const start = () => {
    // Start always begins at the first line, not wherever an earlier visit stopped
    try { sessionStorage.removeItem(dialogueKey(topicId, progress.language, progress.level, progress.nativeLanguage)); } catch {}
    router.push(`/dialogue/${topicId}/practice`);
  };

  return (
    <ModeIntro mode="dialogue" progress={progress} id={topicId} backLabel="All dialogues" title={topic?.title} error={topicsError}
      picture={topic && <Cover src={topic.cover} seed={topic.id} title={topic.title} mode="dialogue" eager size={72} />}
      facts={topic && [progress.language, progress.level, `With a ${topic.partner.toLowerCase()}`, ...(topic.attempts > 0 ? [`Best ${topic.bestScore.toFixed(1)} of 5`] : [])]}
      actions={<button onClick={start} className={`${DARK_BTN} w-full sm:w-auto sm:px-12`}>Start</button>}>
      <p>Practise a scripted conversation. Listen to the other person, then read your part out loud.</p>
      <p className="mt-2">Translations are in {progress.nativeLanguage}.</p>
    </ModeIntro>
  );
}
