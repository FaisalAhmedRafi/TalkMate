"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Star } from "lucide-react";
import { Modal } from "@/components/Modal";
import { ModeHome, UnitCard } from "@/components/mode/ModeShell";
import { MAIN_BTN, QUIET_BTN } from "@/components/mode/parts";
import { useWord } from "@/components/word/WordProvider";

// Word Mode home: ten units of twelve stars. Each star is one word lesson.
export default function WordUnitsPage() {
  const router = useRouter();
  const { units, unitsError, reloadUnits, progress } = useWord();
  const [ask, setAsk] = useState<string | null>(null); // the word waiting on the "Ready to get back?" pop-up
  const words = units?.units.flatMap((u) => u.words) ?? [];
  const started = words.find((w) => w.inProgress);
  const next = started ?? words.find((w) => !w.passed);

  // A lesson that was opened but not finished asks first; anything else just starts from the beginning.
  const open = (id: string, inProgress: boolean) => (inProgress ? setAsk(id) : router.push(`/word/${id}`));

  return (
    <ModeHome mode="word" progress={progress} lead="One star is one word: see it, hear it and say it in three sentences." done={units?.passed ?? 0} total={units?.total ?? 0} unit="words"
      next={next && { href: `/word/${next.id}`, label: started ? "Continue your word" : "Next word" }}
      error={unitsError} onRetry={reloadUnits} loading={!units}>
      <div className="grid gap-3 sm:gap-4 xl:grid-cols-2">
        {units?.units.map((u) => (
          <UnitCard key={u.number} mode="word" number={u.number} done={u.words.filter((w) => w.passed).length} total={u.words.length}>
            <div className="grid grid-cols-6 gap-2 sm:gap-3">
              {u.words.map((w, i) => (
                <button key={w.id} onClick={() => open(w.id, w.inProgress)}
                  aria-label={`Word ${i + 1} of unit ${u.number}${w.passed ? ", completed" : w.inProgress ? ", in progress" : ""}`}
                  className={`lift relative grid aspect-square place-items-center rounded-2xl rounded-bl-[0.3rem] ${
                    w.passed ? "bg-sun text-night hover:bg-ink hover:text-canvas" : w.inProgress ? "bg-azure text-night hover:bg-ink hover:text-canvas" : "bg-surface-2 text-muted hover:bg-surface-3 hover:text-ink"}`}>
                  <Star size={24} aria-hidden="true" className={`h-1/2 w-1/2 ${w.passed ? "fill-current" : w.inProgress ? "fill-current [fill-opacity:0.3]" : "fill-line/10"}`} />
                </button>
              ))}
            </div>
          </UnitCard>
        ))}
      </div>
      {units && (
        <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
          {[["bg-sun", "Learned"], ["bg-azure", "Started"], ["bg-surface-3", "New"]].map(([color, text]) => (
            <li key={text} className="flex items-center gap-2"><span aria-hidden="true" className={`h-3.5 w-3.5 rounded ${color}`} /> {text}</li>
          ))}
        </ul>
      )}

      {ask && (
        <Modal label="Continue this word?" onClose={() => setAsk(null)}>
          <span aria-hidden="true" className="bubble tail-bl grid h-20 w-20 place-items-center bg-azure text-night"><BookOpen size={36} /></span>
          <h2 className="mt-6 text-2xl font-extrabold">Ready to get back?</h2>
          <p className="mt-2 leading-relaxed text-muted">Your progress is saved. You can continue where you left off or start over.</p>
          <div className="mt-6 grid gap-3">
            <button onClick={() => router.push(`/word/${ask}`)} className={MAIN_BTN}>Continue the exercise</button>
            <button onClick={() => router.push(`/word/${ask}?restart=1`)} className={QUIET_BTN}>Start over</button>
          </div>
        </Modal>
      )}
    </ModeHome>
  );
}
