"use client";
import { ViewTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Cover, ModeHome, UnitCard } from "@/components/mode/ModeShell";
import { useSentence } from "@/components/sentence/SentenceProvider";

const SENTENCE_LEAD = "Learn everyday phrases by saying them. Hear a sentence, read it out loud and see which words came through.";

// Page 0: every unit and its three skills, with overall progress.
export default function SentenceUnitsPage() {
  const { units, unitsError, reloadUnits, progress } = useSentence();
  const next = units?.units.flatMap((u) => u.skills).find((k) => !k.passed);

  return (
    <ModeHome mode="sentence" progress={progress} lead={SENTENCE_LEAD} done={units?.passed ?? 0} total={units?.total ?? 0} unit="skills"
      next={next && { href: `/sentence/${next.id}`, label: `Next: ${next.title}` }}
      error={unitsError} onRetry={reloadUnits} loading={!units} credit="photos">
      <div className="space-y-3 sm:space-y-4">
        {units?.units.map((u) => (
          <UnitCard key={u.number} mode="sentence" number={u.number} title={u.title} done={u.skills.filter((k) => k.passed).length} total={u.skills.length}>
            {/* a row with a small picture on phones, a picture tile from sm */}
            <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4">
              {u.skills.map((k) => (
                <li key={k.id}>
                  <Link href={`/sentence/${k.id}`} aria-label={`${k.title}${k.passed ? `, completed, best ${k.bestScore.toFixed(1)} of 5` : ""}`}
                    className="group flex items-center gap-4 sm:relative sm:block sm:aspect-[4/3]">
                    <ViewTransition name={`sentence-${k.id}`} share="morph" default="none">
                      <span className="tail-bl relative block h-20 w-28 shrink-0 overflow-hidden rounded-2xl bg-surface-2 sm:absolute sm:inset-0 sm:h-auto sm:w-auto sm:rounded-3xl sm:rounded-bl-[0.3rem]">
                        <Cover src={k.cover} seed={k.id} title={`${k.title} ${k.description ?? ""}`} mode="sentence" size={36} />
                      </span>
                    </ViewTransition>
                    <span className="min-w-0 flex-1 font-display font-bold leading-tight sm:absolute sm:bottom-2 sm:left-2 sm:max-w-[calc(100%-1rem)] sm:rounded-2xl sm:rounded-bl-[0.3rem] sm:bg-canvas sm:px-3.5 sm:py-2.5">{k.title}</span>
                    {k.passed ? (
                      <span className="flex items-center gap-1 rounded-full bg-mint px-3 py-1.5 text-sm font-bold leading-none text-canvas sm:absolute sm:right-2 sm:top-2"><Check size={15} strokeWidth={3} aria-hidden="true" /> {k.bestScore.toFixed(1)}</span>
                    ) : <ArrowRight size={20} aria-hidden="true" className="mr-1 text-muted sm:hidden" />}
                  </Link>
                </li>
              ))}
            </ul>
          </UnitCard>
        ))}
      </div>
    </ModeHome>
  );
}
