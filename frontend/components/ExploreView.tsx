"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Lock, Play } from "lucide-react";
import { TabHeader } from "@/components/dashboard/TabHeader";
import { MODE_LOOK, TAB_TONE } from "@/components/dashboard/looks";
import { TONE } from "@/components/marketing/tones";
import { CoverFallback, MODE_ICON } from "@/components/ui/Glyph";
import { CharacterPortrait } from "@/components/characters/CharacterPortrait";
import { api, type CharacterInfo, type DebateTopicInfo, type DialogueTopicInfo, type FlashTopicInfo, type PhotoItem, type RoleplayScenarioInfo, type SentenceSkill, type WordStar } from "@/lib/api";
import { localDay } from "@/lib/dates";
import { pickDaily, seeded } from "@/lib/explore";
import { MODES, type ModeId } from "@/lib/modes";

type Data = {
  roleplay?: RoleplayScenarioInfo[]; characters?: CharacterInfo[]; dialogue?: DialogueTopicInfo[]; flashcards?: FlashTopicInfo[];
  debate?: DebateTopicInfo[]; words?: WordStar[]; sentences?: SentenceSkill[]; photos?: PhotoItem[];
};
type Daily = { mode: string; title: string; href: string; cover: string | null };

const modeOf = (id: string) => MODES.find((m) => m.id === id)!;

/** Explore: today's picks for every learning mode, chosen from the lists the mode pages use. Frontend only. */
export function ExploreView({ premium, onLocked }: { premium: boolean; onLocked: (mode: string) => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const day = localDay();

  const load = useCallback(() => {
    setError(null);
    // allSettled: one failing mode only hides its own section
    Promise.allSettled([
      api.roleplay.scenarios(), api.characters.list(), api.dialogue.topics(), api.flashcards.topics(),
      api.debate.topics(), api.word.units(), api.sentence.units(), api.photos.units(),
    ]).then(([rp, ch, di, fl, de, wo, se, ph]) => {
      const ok = <T,>(r: PromiseSettledResult<T>) => (r.status === "fulfilled" ? r.value : undefined);
      const d: Data = {
        roleplay: ok(rp)?.scenarios, characters: ok(ch)?.characters, dialogue: ok(di)?.topics, flashcards: ok(fl)?.topics,
        debate: ok(de)?.topics, words: ok(wo)?.units.flatMap((u) => u.words), sentences: ok(se)?.units.flatMap((u) => u.skills),
        photos: ok(ph)?.units.flatMap((u) => u.photos),
      };
      if (Object.values(d).every((v) => !v?.length)) {
        const first = [rp, ch, di, fl, de, wo, se, ph].find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
        setError(first?.reason instanceof Error ? first.reason.message : "Couldn't load today's picks");
      }
      setData(d);
    });
  }, []);
  useEffect(() => { load(); }, [load]);

  // The daily pick is one item from one mode, chosen by the date; that item is left out of its own section below.
  const daily = data ? dailyPick(data, day) : null;
  const without = <T extends { id: string }>(list: T[] | undefined, mode: string) => (list ?? []).filter((x) => !(daily && daily.mode === mode && daily.id === x.id));

  const link = (mode: string, href: string, children: ReactNode, className: string, label?: string, key?: string) =>
    premium
      ? <Link key={key} href={href} aria-label={label} className={className}>{children}</Link>
      : <button key={key} type="button" aria-label={label} onClick={() => onLocked(modeOf(mode).title)} className={`${className} text-left`}>{children}</button>;

  const open = <T,>(list: T[] | undefined, n: number, salt: string, done: (t: T) => boolean) => pickDaily(list ?? [], n, day, salt, done);

  const roleplays = data ? open(without(data.roleplay, "roleplay"), 2, "roleplay", (s) => s.practiced) : [];
  const characters = data ? open(without(data.characters, "characters"), 5, "characters", (c) => c.saved > 0) : [];
  const dialogues = data ? open(without(data.dialogue, "dialogue"), 2, "dialogue", (t) => t.passed) : [];
  const flashcards = data ? open(without(data.flashcards, "flashcards"), 5, "flashcards", (t) => t.completed) : [];
  const debates = data ? open(without(data.debate, "debate"), 2, "debate", (t) => t.debated) : [];
  const sentences = data ? open(data.sentences, 2, "sentence", (s) => s.passed) : [];
  const words = data ? open(data.words, 5, "word", (w) => w.passed) : [];
  const wordKey = words.map((w) => w.id).join(",");
  const [wordCovers, setWordCovers] = useState<Record<string, string | null>>({});
  useEffect(() => {
    if (!wordKey) return;
    let live = true;
    api.word.covers(wordKey.split(",")).then((r) => { if (live) setWordCovers(r.covers); }).catch(() => {});
    return () => { live = false; };
  }, [wordKey]);
  const photos = data ? open(data.photos, 5, "photo", (p) => p.passed) : [];

  const cover = (mode: string, t: { id: string; title: string; cover?: string | null }, shape: string) =>
    link(mode, `/${mode}/${t.id}`, <Cover title={t.title} cover={t.cover ?? null} seed={t.id} />, `lift bubble tail-bl relative block w-full overflow-hidden ${shape}`, undefined, t.id);

  return (
    <div className="mx-auto w-full max-w-[1240px]">
      <TabHeader tone={TAB_TONE.explore} title="Explore" lead="Something new from every mode, chosen for today. Fresh picks arrive at midnight." />

      {error && (
        <div role="alert" className="bubble tail-tl mt-4 flex flex-wrap items-center justify-between gap-4 bg-surface p-6">
          <p>{error}</p>
          <button onClick={() => { setData(null); load(); }} className="lift min-h-11 rounded-full bg-sun px-5 font-bold text-night hover:bg-ink hover:text-canvas">Try again</button>
        </div>
      )}
      {!data && !error && (
        <div role="status" className="mt-4 grid gap-4 lg:grid-cols-6">
          <span className="sr-only">Loading today's picks</span>
          <div aria-hidden="true" className="bubble tail-tl h-72 bg-sun/25 lg:col-span-6" />
          <div aria-hidden="true" className="bubble tail-bl h-72 bg-surface lg:col-span-6" />
        </div>
      )}

      {data && !error && (
        <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-6">
          {daily && (
            <section aria-labelledby="daily-pick" className="lg:col-span-6">
              {link(daily.modeId, daily.href, <>
                <span className="bubble tail-br relative block min-h-52 overflow-hidden sm:min-h-72 sm:w-1/2"><Cover title="" cover={daily.cover} seed={daily.id} /></span>
                <span className="flex flex-1 flex-col justify-between gap-6 px-3 pb-4 sm:py-5 sm:pl-4">
                  <span className="font-semibold">Today's pick from {daily.mode}</span>
                  <span>
                    <span id="daily-pick" role="heading" aria-level={2} className="block text-balance font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl">{daily.title}</span>
                    <span className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-canvas px-6 font-bold text-ink">{premium ? <Play size={17} aria-hidden="true" className="fill-ink" /> : <Lock size={17} aria-hidden="true" />} Try it now</span>
                  </span>
                </span>
              </>, `lift bubble tail-tl flex w-full flex-col gap-4 p-3 sm:flex-row ${TONE.sun}`)}
            </section>
          )}

          {characters.length > 0 && (
            <Card mode="characters" plain className="lg:col-span-6">
              <Scroller label="Today's characters" item="w-[min(13rem,62vw)] xl:w-[calc((100%-3rem)/5)]">
                {characters.map((c) => link("characters", `/characters/${c.id}`, <>
                  <CharacterPortrait id={c.id} emoji={c.emoji} hue={c.hue} cover={c.cover} />
                  <Title text={c.name} />
                </>, "lift bubble tail-bl relative block aspect-[4/5] w-full overflow-hidden", undefined, c.id))}
              </Scroller>
            </Card>
          )}

          {roleplays.length > 0 && <Card mode="roleplay" className="lg:col-span-2"><Pair>{roleplays.map((t) => cover("roleplay", t, "aspect-[4/5]"))}</Pair></Card>}
          {dialogues.length > 0 && <Card mode="dialogue" className="lg:col-span-2"><Pair>{dialogues.map((t) => cover("dialogue", t, "aspect-[4/5]"))}</Pair></Card>}
          {sentences.length > 0 && <Card mode="sentence" className="lg:col-span-2"><Pair>{sentences.map((t) => cover("sentence", t, "aspect-[4/5]"))}</Pair></Card>}

          {words.length > 0 && (
            <Card mode="word" className="lg:col-span-3" action={link("word", `/word/${words[0].id}`, "Play now", action)}>
              <Strip>{words.map((w) => <Thumb key={w.id} src={wordCovers[w.id] ?? null} seed={w.id} />)}</Strip>
            </Card>
          )}
          {photos.length > 0 && (
            <Card mode="photo" className="lg:col-span-3" action={link("photo", `/photo/${photos[0].id}`, "Start now", action)}>
              <Strip>{photos.map((p) => <Thumb key={p.id} src={p.image} seed={p.id} />)}</Strip>
            </Card>
          )}

          {flashcards.length > 0 && (
            <Card mode="flashcards" className="lg:col-span-3">
              <Scroller label="Today's cards" item="w-[min(14rem,62vw)]">{flashcards.map((t) => cover("flashcards", t, "aspect-[4/3]"))}</Scroller>
            </Card>
          )}
          {debates.length > 0 && <Card mode="debate" className="lg:col-span-3"><Pair>{debates.map((t) => cover("debate", t, "aspect-square sm:aspect-[4/3]"))}</Pair></Card>}
        </div>
      )}
      {data && !error && <p className="mt-8 text-center text-xs text-muted">Photos from <a href="https://pixabay.com" target="_blank" rel="noreferrer" className="underline">Pixabay</a> and <a href="https://www.pexels.com" target="_blank" rel="noreferrer" className="underline">Pexels</a>; characters from <a href="https://www.wikipedia.org" target="_blank" rel="noreferrer" className="underline">Wikipedia</a>.</p>}
      {data && !premium && !error && (
        <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted"><Lock size={12} aria-hidden="true" /> Picks open the Premium modes.</p>
      )}
    </div>
  );
}

/** Chooses today's daily pick: one mode by date, one open item in it. Returns null when nothing loaded. */
function dailyPick(d: Data, day: string): (Daily & { id: string; modeId: string }) | null {
  const options: (Daily & { id: string; modeId: string })[] = [];
  const add = <T extends { id: string }>(modeId: string, list: T[] | undefined, done: (t: T) => boolean, make: (t: T) => Omit<Daily, "mode">) => {
    const item = pickDaily(list ?? [], 1, day, `daily:${modeId}`, done)[0];
    if (item) options.push({ ...make(item), id: item.id, modeId, mode: modeOf(modeId).title });
  };
  add("debate", d.debate, (t) => t.debated, (t) => ({ title: t.title, href: `/debate/${t.id}`, cover: t.cover }));
  add("roleplay", d.roleplay, (s) => s.practiced, (s) => ({ title: s.title, href: `/roleplay/${s.id}`, cover: s.cover }));
  add("dialogue", d.dialogue, (t) => t.passed, (t) => ({ title: t.title, href: `/dialogue/${t.id}`, cover: t.cover }));
  add("flashcards", d.flashcards, (t) => t.completed, (t) => ({ title: t.title, href: `/flashcards/${t.id}`, cover: t.cover }));
  if (!options.length) return null;
  return options[Math.floor(seeded(`${day}:daily`)() * options.length)];
}

const action = "lift inline-flex min-h-11 shrink-0 items-center rounded-full bg-canvas px-5 text-sm font-bold text-ink hover:bg-ink hover:text-canvas";

/** One mode's picks on a block in that mode's colour ("plain" keeps it quiet, for a row of portraits). */
function Card({ mode, plain, action, className = "", children }: { mode: ModeId; plain?: boolean; action?: ReactNode; className?: string; children: ReactNode }) {
  const m = modeOf(mode);
  const Icon = MODE_ICON[mode];
  const tone = TONE[MODE_LOOK[mode].tone];
  return (
    <section aria-label={m.title} className={`reveal bubble tail-tl flex min-w-0 flex-col gap-4 p-4 sm:p-5 ${plain ? "bg-surface" : tone} ${className}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl rounded-bl-[0.3rem] ${plain ? tone : "bg-canvas text-ink"}`}><Icon size={21} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-extrabold leading-tight">{m.title}</h2>
          <p className={`mt-0.5 text-pretty text-sm font-medium leading-snug ${plain ? "text-muted" : ""}`}>{m.desc}</p>
        </div>
        {action && <div className="hidden sm:block">{action}</div>}
      </div>
      <div className="mt-auto">{children}</div>
      {action && <div className="sm:hidden">{action}</div>}
    </section>
  );
}

const Pair = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-2.5 sm:gap-3">{children}</div>;

/** Picture (or a line icon on a tinted tile) with the title in a bubble. */
function Cover({ title, cover, seed }: { title: string; cover: string | null; seed: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      {cover && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" loading="lazy" onError={() => setFailed(true)} className="zoom absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0 bg-surface"><CoverFallback seed={seed} title={title} size={40} /></span>
      )}
      {title && <Title text={title} />}
    </>
  );
}
const Title = ({ text }: { text: string }) => (
  <span lang="en" className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] hyphens-auto rounded-2xl rounded-bl-[0.3rem] bg-canvas px-3 py-2 text-sm font-bold leading-tight text-ink">{text}</span>
);

/** Five equal square pictures. */
const Strip = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-5 gap-2 sm:gap-3">{children}</div>;

/** One square slot of fixed size: the picture fills it (cropped), or a line icon if there is none yet. */
function Thumb({ src, seed }: { src: string | null; seed: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <span className="relative block aspect-square overflow-hidden rounded-2xl rounded-bl-[0.3rem] bg-surface">
      {src && !failed
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
        : <span className="absolute inset-0"><CoverFallback seed={seed} title={seed} size={20} /></span>}
    </span>
  );
}

/** Swipeable row that stops on each item, with arrow buttons while there is more to see. */
function Scroller({ label, item, children }: { label: string; item: string; children: ReactNode[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const measure = useCallback(() => {
    const el = ref.current;
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    measure();
    const seen = new ResizeObserver(measure);
    if (ref.current) seen.observe(ref.current);
    return () => seen.disconnect();
  }, [measure]);
  const go = (dir: number) => ref.current?.scrollBy({ left: dir * ((ref.current.firstElementChild as HTMLElement).offsetWidth + 12), behavior: "smooth" });
  const arrow = "lift grid h-11 w-11 place-items-center rounded-full bg-canvas text-ink hover:bg-ink hover:text-canvas disabled:pointer-events-none disabled:opacity-40";

  return (
    <div>
      <ul ref={ref} onScroll={measure} aria-label={label} className="flex snap-x snap-mandatory gap-3 overflow-x-auto pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children.map((c, i) => <li key={i} className={`shrink-0 snap-start ${item}`}>{c}</li>)}
      </ul>
      {!(edge.start && edge.end) && (
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={() => go(-1)} disabled={edge.start} aria-label={`Previous, ${label}`} className={arrow}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" onClick={() => go(1)} disabled={edge.end} aria-label={`Next, ${label}`} className={arrow}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
