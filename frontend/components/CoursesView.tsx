"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { TabHeader } from "@/components/dashboard/TabHeader";
import { TAB_TONE } from "@/components/dashboard/looks";
import { TONE, type Tone } from "@/components/marketing/tones";
import { iconFor } from "@/components/ui/Glyph";
import { api } from "@/lib/api";
import { COURSES, COURSE_GROUPS, COURSE_PHOTO, courseById, type Course } from "@/lib/courses";

// Static class names so Tailwind can see them; each course gets one by its position.
// Calm brand tints (no rainbow): the icon or photo carries the variety.
const TILES = [
  "from-brand-600 to-brand-800", "from-brand-700 to-brand-900", "from-surface-3 to-brand-900", "from-brand-500 to-brand-700",
];
export const tileOf = (c: Course) => TILES[COURSES.indexOf(c) % TILES.length];

// One photo per course, searched by its phrase in COURSE_PHOTO (12 searches max per call). The result is cached for the page's lifetime,
// so Courses, the Learn tab and the course picker share one request. Without photos the gradient + emoji stay.
let coversCache: Promise<Record<string, string | null>> | null = null;
function loadCourseCovers() {
  if (!coversCache) {
    const phrases = [...new Set(Object.values(COURSE_PHOTO))];
    const chunks: string[][] = [];
    for (let i = 0; i < phrases.length; i += 12) chunks.push(phrases.slice(i, i + 12));
    coversCache = Promise.allSettled(chunks.map((c) => api.word.unitCovers(c))).then((rs) => {
      const merged: Record<string, string | null> = {};
      for (const r of rs) if (r.status === "fulfilled") Object.assign(merged, r.value.covers);
      if (!Object.keys(merged).length) coversCache = null; // everything failed: allow a retry next time
      return merged;
    });
  }
  return coversCache;
}

/** Course photos keyed by the COURSE_PHOTO phrase. Empty until they arrive (or when they can't be loaded). */
export function useCourseCovers() {
  const [covers, setCovers] = useState<Record<string, string | null>>({});
  useEffect(() => {
    let live = true;
    loadCourseCovers().then((c) => { if (live) setCovers(c); });
    return () => { live = false; };
  }, []);
  return covers;
}

/** A course's picture on its gradient tile, with a line icon underneath as the fallback. `className` sets the size and shape. */
export function CourseThumb({ course, covers, className = "" }: { course: Course; covers: Record<string, string | null>; className?: string }) {
  const src = covers[COURSE_PHOTO[course.id]];
  return (
    <span className={`theme-dark relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br ${tileOf(course)} ${className}`}>
      <CourseIcon course={course} />
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" draggable={false}
          onError={(e) => { e.currentTarget.style.display = "none"; }} className="zoom absolute inset-0 h-full w-full object-cover" />
      )}
    </span>
  );
}

// One colour per group; level courses change with their CEFR band (A, B, C).
const BAND: Record<string, Tone> = { A: "mint", B: "azure", C: "violet" };
const toneOf = (c: Course): Tone => (c.group === "level" ? BAND[c.badge?.[0] ?? "A"] : c.group === "lifestyle" ? "blush" : "sun");

/** Courses: every course as a card. Picking one makes it the selected course and opens its learning path. */
export function CoursesView({ selected, onSelect }: { selected: string; onSelect: (c: Course) => void }) {
  const covers = useCourseCovers();
  const current = courseById(selected);

  return (
    <div className="mx-auto w-full max-w-[1240px]">
      <TabHeader tone={TAB_TONE.courses} title="Courses" lead="Guided paths of words, sentences and dialogues. Pick one and it opens on Learn."
        aside={(
          <button onClick={() => onSelect(current)} className="lift bubble tail-br flex w-full items-center gap-4 bg-canvas p-3 pr-6 text-left text-ink hover:bg-surface-2">
            <CourseThumb course={current} covers={covers} className="h-16 w-16 rounded-2xl" />
            <span className="min-w-0">
              <span className="block text-sm text-muted">Your course</span>
              <span className="flex items-center gap-2 font-display text-lg font-extrabold leading-tight">{current.title} <ArrowRight size={18} aria-hidden="true" className="shrink-0" /></span>
            </span>
          </button>
        )}>
        {COURSE_GROUPS.map((g) => <a key={g.id} href={`#courses-${g.id}`} className="lift rounded-full bg-canvas px-3.5 py-2.5 text-sm font-bold text-ink hover:bg-ink hover:text-canvas sm:px-4">{g.title.replace(/ courses$/, "")}<span className="max-sm:sr-only"> courses</span></a>)}
      </TabHeader>

      {COURSE_GROUPS.map((g) => (
        <section key={g.id} id={`courses-${g.id}`} className="scroll-mt-4 pt-10" aria-label={g.title}>
          <h2 className="font-display text-2xl font-extrabold tracking-tight">{g.title}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {COURSES.filter((c) => c.group === g.id).map((c) => (
              <li key={c.id} className="reveal">
                <button onClick={() => onSelect(c)} aria-current={c.id === selected ? "true" : undefined}
                  className={`lift bubble tail-bl flex h-full w-full flex-col gap-3 p-2.5 text-left sm:p-3 ${TONE[toneOf(c)]}`}>
                  <span className="relative block w-full">
                    <CourseThumb course={c} covers={covers} className="bubble tail-tr aspect-[16/11] w-full" />
                    {c.badge && <span className="absolute bottom-2 left-2 rounded-full bg-canvas px-2.5 py-1 text-xs font-bold text-ink">{c.badge}</span>}
                  </span>
                  <span className="block px-1.5 pb-1.5">
                    <span className="block text-balance font-display text-base font-extrabold leading-tight sm:text-lg">{c.title}</span>
                    <span className="mt-1.5 block text-pretty text-sm font-medium leading-snug">{c.desc}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function CourseIcon({ course }: { course: Course }) {
  const Icon = iconFor(`${course.title} ${course.desc ?? ""}`, "word");
  return <Icon aria-hidden="true" size={22} strokeWidth={1.75} className="text-ink/85" />;
}
