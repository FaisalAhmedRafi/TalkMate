"use client";
import { ViewTransition } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { Cover, ModeHome, UnitCard } from "@/components/mode/ModeShell";
import { usePhoto } from "@/components/photo/PhotoProvider";

// Photo Mode home: every photo of a unit, six in a row, each with its star. The picture grows into its own page.
export default function PhotoUnitsPage() {
  const { units, unitsError, reloadUnits, progress } = usePhoto();
  const next = units?.units.flatMap((u) => u.photos).find((p) => !p.passed);

  return (
    <ModeHome mode="photo" progress={progress} lead="Describe a photo and get feedback on your words and grammar." done={units?.passed ?? 0} total={units?.total ?? 0} unit="photos"
      next={next && { href: `/photo/${next.id}`, label: "Next photo" }} error={unitsError} onRetry={reloadUnits} loading={!units}>
      <div className="space-y-3 sm:space-y-4">
        {units?.units.map((u) => (
          <UnitCard key={u.number} mode="photo" number={u.number} done={u.photos.filter((p) => p.passed).length} total={u.photos.length}>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
              {u.photos.map((p, i) => (
                <li key={p.id}>
                  <Link href={`/photo/${p.id}`} aria-label={`Photo ${i + 1} of unit ${u.number}${p.passed ? ", completed" : ""}`} className="lift relative block aspect-square">
                    <ViewTransition name={`photo-${p.id}`} share="morph" default="none">
                      <span className={`absolute inset-0 block overflow-hidden rounded-3xl bg-surface-2 ${i % 2 ? "rounded-br-[0.3rem]" : "rounded-bl-[0.3rem]"}`}>
                        <Cover src={p.image} seed={p.id} title="" mode="photo" size={32} />
                      </span>
                    </ViewTransition>
                    <span className={`absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full ${p.passed ? "bg-sun text-canvas" : "bg-canvas text-muted"}`}>
                      <Star size={18} aria-hidden="true" className={p.passed ? "fill-canvas" : ""} />
                    </span>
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
