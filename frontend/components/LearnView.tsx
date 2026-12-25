"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Lock, Play } from "lucide-react";
import { CourseThumb, useCourseCovers } from "@/components/CoursesView";
import { Go } from "@/components/dashboard/Go";
import { Ring } from "@/components/dashboard/Ring";
import { TabHeader } from "@/components/dashboard/TabHeader";
import { MODE_LOOK, TAB_TONE } from "@/components/dashboard/looks";
import type { CoursePath, PathUnit, Step } from "@/components/dashboard/useCoursePath";
import { TONE } from "@/components/marketing/tones";
import { MODE_ICON } from "@/components/ui/Glyph";
import { COURSES, COURSE_GROUPS, type Course } from "@/lib/courses";

type Props = { course: Course; path: CoursePath; premium: boolean; onSelectCourse: (c: Course) => void; onLocked: (mode: string) => void };

/** Learn: the learning path of the selected course. A finished exercise takes the colour of its mode, so the path fills with colour. */
export function LearnView({ course, path, premium, onSelectCourse, onLocked }: Props) {
  const { units, next, percent, done, total, ready } = path;
  return (
    <div className="mx-auto w-full max-w-[1000px]">
      <TabHeader tone={TAB_TONE.learn} title={course.title} lead="Every unit has a word, a sentence and a dialogue. Finish them in order, or jump to the one you need."
        compact aside={(
          <Ring value={percent} size={136} small={92} thick={13} label="Course progress" text={`${done} of ${total} exercises done`}>
            <span className="block font-display text-xl font-extrabold leading-none sm:text-3xl">{percent}%</span>
            <span className="mt-1 hidden text-xs font-semibold sm:block">{done} of {total}</span>
          </Ring>
        )}>
        {ready && next && (
          <Go href={next.step.href} locked={!premium} onLocked={() => onLocked(next.step.modeTitle)}
            className="lift inline-flex min-h-12 items-center gap-2 rounded-full bg-canvas px-5 font-bold text-ink hover:bg-ink hover:text-canvas sm:px-6">
            {premium ? <Play size={17} aria-hidden="true" className="fill-current" /> : <Lock size={17} aria-hidden="true" />} {done ? "Continue" : "Start"}
          </Go>
        )}
        <CoursePicker course={course} onSelect={onSelectCourse} />
      </TabHeader>

      <ol className="relative mt-8 flex flex-col gap-4 before:absolute before:bottom-24 before:left-[1.4375rem] before:top-6 before:w-0.5 before:bg-surface-3 sm:before:left-[1.6875rem]">
        {units.map((u) => <UnitRow key={`${course.id}-${u.n}`} u={u} next={ready ? next?.step ?? null : null} premium={premium} onLocked={onLocked} />)}
      </ol>
    </div>
  );
}

function UnitRow({ u, next, premium, onLocked }: { u: PathUnit; next: Step | null; premium: boolean; onLocked: (mode: string) => void }) {
  const finished = u.steps.every((s) => s.done);
  const current = !!next && u.steps.includes(next);
  return (
    <li className="reveal relative grid grid-cols-[3rem_minmax(0,1fr)] gap-3 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-4">
      <span aria-hidden="true" className={`grid h-12 w-12 place-items-center rounded-2xl rounded-br-[0.3rem] font-display text-lg font-extrabold sm:h-14 sm:w-14 sm:text-xl ${finished ? TONE.mint : current ? TONE.sun : "bg-surface-3 text-ink"}`}>
        {finished ? <Check size={24} strokeWidth={3} /> : u.n}
      </span>
      <section aria-label={`Unit ${u.n}: ${u.title}`} className="bubble tail-tl flex flex-col gap-4 bg-surface p-3 md:flex-row md:p-4">
        <div className="bubble tail-bl relative h-28 shrink-0 overflow-hidden bg-surface-2 md:h-auto md:w-44">
          {u.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={u.cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          )}
        </div>
        <div className="min-w-0 flex-1 px-1 pb-1 md:px-0">
          <h2 className="font-display text-xl font-extrabold leading-tight"><span className="sr-only">Unit {u.n}: </span>{u.title}</h2>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {u.steps.map((s) => <StepTile key={s.href} s={s} next={s === next} premium={premium} onLocked={onLocked} />)}
          </ul>
        </div>
      </section>
    </li>
  );
}

function StepTile({ s, next, premium, onLocked }: { s: Step; next: boolean; premium: boolean; onLocked: (mode: string) => void }) {
  const tone = TONE[MODE_LOOK[s.mode].tone];
  const Icon = MODE_ICON[s.mode];
  return (
    <li>
      <Go href={s.href} locked={!premium} onLocked={() => onLocked(s.modeTitle)}
        className={`lift flex h-full w-full items-center gap-3 rounded-2xl rounded-bl-[0.3rem] p-3 text-left sm:flex-col sm:items-stretch sm:justify-between sm:gap-4 ${s.done ? tone : next ? TONE.sun : "bg-surface-2 hover:bg-surface-3"}`}>
        <span className="flex items-center justify-between gap-2">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${s.done || next ? "bg-canvas text-ink" : tone}`}><Icon size={19} aria-hidden="true" /></span>
          {next && <span className="hidden rounded-full bg-canvas px-3 py-1 text-xs font-bold text-ink sm:inline">Next</span>}
          {s.done && <Check size={20} strokeWidth={3} aria-hidden="true" className="hidden sm:block" />}
          {!premium && !s.done && !next && <Lock size={15} aria-hidden="true" className="hidden text-muted sm:block" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-pretty text-[0.9375rem] font-bold leading-snug">{s.title}</span>
          <span className={`mt-0.5 block text-[0.8125rem] font-medium ${s.done || next ? "" : "text-muted"}`}>{s.modeTitle}{s.done && <span className="sr-only">, finished</span>}</span>
        </span>
        {(s.done || next) && <span className="shrink-0 text-xs font-bold sm:hidden" aria-hidden="true">{s.done ? <Check size={20} strokeWidth={3} /> : "Next"}</span>}
      </Go>
    </li>
  );
}

/** "Change course": every course in one list, opened next to its button. */
function CoursePicker({ course, onSelect }: { course: Course; onSelect: (c: Course) => void }) {
  const covers = useCourseCovers(); // same photos as the Courses tab
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", off); window.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); window.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-haspopup="listbox" aria-expanded={open}
        className="lift inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-night/40 px-5 font-bold hover:border-night hover:bg-night hover:text-snow">
        Change course <ChevronDown size={17} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="listbox" aria-label="Courses" className="grow-in absolute left-0 top-full z-20 mt-2 max-h-[55vh] w-[min(20rem,calc(100vw-5rem))] overflow-y-auto rounded-3xl rounded-tl-[0.3rem] bg-surface-2 p-2 text-ink shadow-2xl">
          {COURSE_GROUPS.map((g) => (
            <div key={g.id} role="group" aria-label={g.title} className="mb-1">
              <p aria-hidden="true" className="px-3 pb-1 pt-2 text-sm font-semibold text-muted">{g.title}</p>
              {COURSES.filter((c) => c.group === g.id).map((c) => (
                <button key={c.id} role="option" aria-selected={c.id === course.id} onClick={() => { setOpen(false); onSelect(c); }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm font-semibold hover:bg-surface-3 ${c.id === course.id ? "bg-surface-3" : ""}`}>
                  <CourseThumb course={c} covers={covers} className="h-9 w-9 rounded-xl" />
                  <span className="flex-1">{c.title}</span>
                  {c.id === course.id ? <Check size={17} aria-hidden="true" className="text-mint-deep" /> : c.badge && <span className="text-xs font-medium text-muted">{c.badge}</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
