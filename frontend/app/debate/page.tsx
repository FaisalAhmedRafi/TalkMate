"use client";
import { useEffect } from "react";
import { useDebate } from "@/components/debate/DebateProvider";
import { Cover, ModeHome, PictureTile, TileGrid } from "@/components/mode/ModeShell";
import { DEBATE_INTRO } from "@/lib/debate";

// Step 1: a grid of topics, each a picture with its title. Picking one opens its intro page.
export default function DebateTopicsPage() {
  const { topics, topicsError, reloadTopics, progress } = useDebate();

  useEffect(() => { reloadTopics(); }, [reloadTopics]);

  return (
    <ModeHome mode="debate" progress={progress} lead={DEBATE_INTRO} done={topics?.debated ?? 0} total={topics?.total ?? 0} unit="topics"
      error={topicsError} onRetry={reloadTopics} loading={!topics} credit="photos">
      <TileGrid>
        {topics?.topics.map((t, i) => (
          <PictureTile key={t.id} mode="debate" id={t.id} i={i} title={t.title} done={t.debated} label={t.debated ? `${t.title}, debated` : t.title}>
            <Cover src={t.cover} seed={t.id} title={t.title} mode="debate" />
          </PictureTile>
        ))}
      </TileGrid>
    </ModeHome>
  );
}
