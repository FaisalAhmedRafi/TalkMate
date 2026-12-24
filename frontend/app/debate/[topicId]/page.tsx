"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useDebate } from "@/components/debate/DebateProvider";
import { Cover, ModeIntro, SavedNote } from "@/components/mode/ModeShell";
import { DARK_BTN } from "@/components/mode/parts";
import type { DebateSide } from "@/lib/api";
import { useDebateId } from "@/lib/debate";

// Step 2: the picture of the chosen topic, the statement and the two sides.
export default function DebateTopicPage() {
  const topicId = useDebateId();
  const router = useRouter();
  const { topics, topicsError, progress } = useDebate();
  const topic = topics?.topics.find((t) => t.id === topicId);

  useEffect(() => {
    if (topics && !topic) router.replace("/debate"); // unknown topic id
  }, [topics, topic, router]);

  // a side with a saved debate is continued; "Start over" tells the chat to throw the saved one away
  const choose = (side: DebateSide, restart = false) => router.push(`/debate/${topicId}/practice?side=${side}${restart ? "&restart=1" : ""}`);
  const saved = (side: DebateSide) => topic?.saved[side] ?? 0;

  return (
    <ModeIntro mode="debate" progress={progress} id={topicId} backLabel="All debates" title={topic?.title} error={topicsError}
      picture={topic && <Cover src={topic.cover} seed={topic.id} title={topic.title} mode="debate" eager size={72} />}
      facts={[progress.language, progress.level, `Feedback in ${progress.nativeLanguage}`]}
      actions={(
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {([["for", ThumbsUp], ["against", ThumbsDown]] as const).map(([side, Icon]) => (
            <div key={side}>
              <button onClick={() => choose(side)} className={`${DARK_BTN} w-full`}>
                <Icon size={19} aria-hidden="true" /> {saved(side) > 0 ? `Continue arguing ${side}` : `Argue ${side}`}
              </button>
              <SavedNote count={saved(side)} onRestart={() => choose(side, true)} />
            </div>
          ))}
        </div>
      )}>
      <p className="text-lg sm:text-xl">{topic?.statement}</p>
      <p className="mt-3">Pick a side. The teacher argues the other one.</p>
    </ModeIntro>
  );
}
