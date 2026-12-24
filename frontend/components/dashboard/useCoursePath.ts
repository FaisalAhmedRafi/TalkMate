"use client";

import { useEffect, useMemo, useState } from "react";
import { api, type DialogueTopicInfo, type SentenceSkill, type WordStar } from "@/lib/api";
import { pathFor, titleize, type Course, type CourseItem, type Unit } from "@/lib/courses";
import type { ModeId } from "@/lib/modes";

export type Step = { n: number; mode: Extract<ModeId, "word" | "sentence" | "dialogue">; modeTitle: string; href: string; title: string; done: boolean };
export type PathUnit = { n: number; title: string; cover: string | null; steps: Step[] };
export type CoursePath = {
  units: PathUnit[]; done: number; total: number; percent: number;
  /** the first exercise that is not finished yet; null when the course is finished */
  next: { unit: PathUnit; step: Step } | null;
  /** false until the finished exercises are known (and when they could not be loaded) */
  ready: boolean;
};

/** The learning path of a course, with the finished exercises marked. Shared by the Home and Learn tabs. */
export function useCoursePath(course: Course, enabled: boolean): CoursePath {
  const [words, setWords] = useState<Record<string, WordStar>>({});
  const [skills, setSkills] = useState<Record<string, SentenceSkill>>({});
  const [topics, setTopics] = useState<Record<string, DialogueTopicInfo>>({});
  const [extras, setExtras] = useState<CourseItem[]>([]); // elements added in the Admin panel that belong to a course
  const [removed, setRemoved] = useState<Set<string>>(new Set()); // "word:friend": built-in elements an admin deleted
  const [covers, setCovers] = useState<Record<string, string | null>>({});
  const [ready, setReady] = useState(false);

  // Check marks come from the progress already saved in the three modes. A mode that fails to load just shows no check marks.
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    Promise.allSettled([api.word.units(), api.sentence.units(), api.dialogue.topics(), api.content.courseItems()]).then(([w, s, d, c]) => {
      if (!live) return;
      if (w.status === "fulfilled") setWords(Object.fromEntries(w.value.units.flatMap((x) => x.words).map((x) => [x.id, x])));
      if (s.status === "fulfilled") setSkills(Object.fromEntries(s.value.units.flatMap((x) => x.skills).map((x) => [x.id, x])));
      if (d.status === "fulfilled") setTopics(Object.fromEntries(d.value.topics.map((x) => [x.id, x])));
      if (c.status === "fulfilled") { setExtras(c.value.items); setRemoved(new Set((c.value.removed ?? []).map((x) => `${x.mode}:${x.id}`))); }
      setReady([w, s, d].every((r) => r.status === "fulfilled"));
    });
    return () => { live = false; };
  }, [enabled]);

  // One photo per unit, searched by the unit title (12 titles at most per call).
  const titlesKey = pathFor(course, extras).map((u) => u.title).join("|");
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const titles = titlesKey.split("|").filter(Boolean);
    const chunks: string[][] = [];
    for (let i = 0; i < titles.length; i += 12) chunks.push(titles.slice(i, i + 12));
    Promise.allSettled(chunks.map((c) => api.word.unitCovers(c))).then((rs) => {
      if (live) setCovers(Object.assign({}, ...rs.map((r) => (r.status === "fulfilled" ? r.value.covers : {}))));
    });
    return () => { live = false; };
  }, [titlesKey, enabled]);

  return useMemo(() => {
    const units = pathFor(course, extras).map((u: Unit) => {
      const has = (mode: string, id: string | null): id is string => !!id && !removed.has(`${mode}:${id}`); // deleted exercises leave the path
      const steps: Omit<Step, "n">[] = [];
      if (has("word", u.word)) steps.push({ mode: "word", modeTitle: "Word Mode", href: `/word/${u.word}`, title: titleize(u.word), done: !!words[u.word]?.passed });
      if (has("sentence", u.sentence)) steps.push({ mode: "sentence", modeTitle: "Sentence Mode", href: `/sentence/${u.sentence}`, title: skills[u.sentence]?.title ?? titleize(u.sentence), done: !!skills[u.sentence]?.passed });
      if (has("dialogue", u.dialogue)) steps.push({ mode: "dialogue", modeTitle: "Dialogue Mode", href: `/dialogue/${u.dialogue}`, title: topics[u.dialogue]?.title ?? titleize(u.dialogue), done: !!topics[u.dialogue]?.passed });
      return { title: u.title, cover: covers[u.title] ?? null, steps: steps.map((s, i) => ({ ...s, n: i + 1 })) };
    }).filter((u) => u.steps.length > 0).map((u, i) => ({ ...u, n: i + 1 }));

    const all = units.flatMap((unit) => unit.steps.map((step) => ({ unit, step })));
    const done = all.filter((x) => x.step.done).length;
    return { units, done, total: all.length, percent: all.length ? Math.round((done / all.length) * 100) : 0, next: all.find((x) => !x.step.done) ?? null, ready };
  }, [course, extras, removed, words, skills, topics, covers, ready]);
}
