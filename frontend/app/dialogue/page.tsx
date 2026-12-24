"use client";
import { useEffect } from "react";
import { useDialogue } from "@/components/dialogue/DialogueProvider";
import { Cover, ModeHome, PictureTile, TileGrid } from "@/components/mode/ModeShell";
import { DIALOGUE_INTRO } from "@/lib/dialogue";

// Step 1: a grid of topics, each a picture with its title. Picking one opens its intro page.
export default function DialogueTopicsPage() {
  const { topics, topicsError, reloadTopics, progress } = useDialogue();
  const next = topics?.topics.find((t) => !t.passed);

  // reload every time the page opens, so the check marks are fresh after a dialogue
  useEffect(() => { reloadTopics(); }, [reloadTopics]);

  return (
    <ModeHome mode="dialogue" progress={progress} lead={DIALOGUE_INTRO} done={topics?.passed ?? 0} total={topics?.total ?? 0} unit="dialogues"
      next={next && { href: `/dialogue/${next.id}`, label: `Next: ${next.title}` }} error={topicsError} onRetry={reloadTopics} loading={!topics} credit="photos">
      <TileGrid>
        {topics?.topics.map((t, i) => (
          <PictureTile key={t.id} mode="dialogue" id={t.id} i={i} title={t.title} sub={`with a ${t.partner.toLowerCase()}`} done={t.passed} label={t.passed ? `${t.title}, completed` : t.title}>
            <Cover src={t.cover} seed={t.id} title={t.title} mode="dialogue" />
          </PictureTile>
        ))}
      </TileGrid>
    </ModeHome>
  );
}
