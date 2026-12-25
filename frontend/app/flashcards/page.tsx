"use client";
import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { useFlashcards } from "@/components/flashcards/FlashcardsProvider";
import { Cover, ModeHome, PictureTile, TileGrid } from "@/components/mode/ModeShell";

// Flashcards home: a Daily review shortcut, then one photo per topic. Opening a topic gives a deck of 15 cards.
export default function FlashcardTopicsPage() {
  const { topics, topicsError, reloadTopics, progress } = useFlashcards();
  const waiting = topics?.reviewCount ?? 0;

  // reload every time the page opens, so the check marks are fresh after a deck
  useEffect(() => { reloadTopics(); }, [reloadTopics]);

  return (
    <ModeHome mode="flashcards" progress={progress} lead="Pick a topic, look at the photo, and sort each word: still learning, or known." unit="words"
      done={topics?.topics.reduce((n, t) => n + t.known, 0) ?? 0} total={topics?.topics.reduce((n, t) => n + t.total, 0) ?? 0}
      error={topicsError} onRetry={reloadTopics} loading={!topics} credit="photos">
      {topics && (
        <>
          <Link href="/flashcards/review" className={`lift bubble tail-tl mb-3 flex items-center gap-4 p-4 sm:mb-4 sm:p-5 ${waiting ? "bg-sun text-night hover:bg-ink hover:text-canvas" : "bg-surface hover:bg-surface-2"}`}>
            <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl rounded-bl-[0.3rem] bg-canvas text-ink"><CalendarDays size={26} /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-xl font-extrabold leading-tight">Daily review</span>
              <span className={`mt-0.5 block text-sm font-medium ${waiting ? "" : "text-muted"}`}>{waiting ? `${waiting} ${waiting === 1 ? "card is" : "cards are"} waiting.` : "Cards you mark “Learning” or flag come back here."}</span>
            </span>
            <ArrowRight size={22} aria-hidden="true" className="mr-1 shrink-0" />
          </Link>
          <TileGrid>
            {topics.topics.map((t, i) => (
              <PictureTile key={t.id} mode="flashcards" id={t.id} i={i} title={t.title} sub={t.known > 0 ? `${t.known} of ${t.total} known` : `${t.total} cards`} done={t.completed}
                label={`${t.title}, ${t.total} flashcards${t.completed ? ", completed" : t.known > 0 ? `, ${t.known} known` : ""}`}>
                <Cover src={t.cover} seed={t.id} title={t.title} mode="flashcards" />
              </PictureTile>
            ))}
          </TileGrid>
        </>
      )}
    </ModeHome>
  );
}
