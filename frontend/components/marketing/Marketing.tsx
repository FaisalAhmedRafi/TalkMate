import { ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { MobileMenu } from "@/components/marketing/MobileMenu";
import { LANGUAGE_LOOK, TONE, guideLook, helloIn } from "@/components/marketing/tones";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { GUIDES } from "@/lib/guides";
import { LANGUAGE_PAGES } from "@/lib/languages";
import { SUPPORT_EMAIL } from "@/lib/site";

const btn = "lift inline-flex min-h-12 items-center justify-center gap-2 rounded-full rounded-bl-md px-7 py-3 font-semibold";
export const btnPrimary = `${btn} bg-sun text-night hover:bg-ink hover:text-canvas`;
export const btnGhost = `${btn} border-2 border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-canvas`;
export const btnDark = `${btn} bg-canvas text-ink hover:bg-ink hover:text-canvas focus-visible:outline-night`; // on a vivid block

export const pageTitle = "text-balance font-display text-[clamp(2.5rem,1.2rem+4.4vw,4.25rem)] font-extrabold leading-[1.03] tracking-[-0.035em]";
export const sectionTitle = "text-balance font-display text-[clamp(2.125rem,1rem+3.4vw,3.5rem)] font-extrabold leading-[1.06] tracking-[-0.03em]";

const NAV = [["Modes", "/#modes"], ["How it works", "/#how-it-works"], ["Languages", "/learn"], ["Guides", "/guides"]] as const;

export function SiteHeader() {
  const link = "rounded-full px-4 py-2 font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink";
  return (
    <header className="sticky top-0 z-30 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-3 px-5">
        <Link href="/" className="flex items-center gap-2 rounded-lg" aria-label="TalkMate home">
          <Image src="/logo/logo-mark.png" alt="" width={40} height={40} className="h-10 w-10 object-contain" loading="eager" />
          <span className="hidden font-display text-xl font-extrabold tracking-tight min-[360px]:inline">TalkMate</span>
        </Link>
        <div className="flex items-center gap-1 text-sm">
          <nav aria-label="Main" className="hidden items-center md:flex">
            {NAV.map(([label, href]) => <Link key={label} href={href} className={link}>{label}</Link>)}
            <Link href="/login" className={link}>Sign in</Link>
          </nav>
          <ThemeToggle className="mr-1 hidden h-11 w-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink md:grid" />
          <Link href="/login" className="lift mx-1 inline-flex min-h-11 items-center rounded-full rounded-bl-md bg-sun px-5 font-semibold text-night hover:bg-ink hover:text-canvas">Get started</Link>
          <MobileMenu links={[...NAV, ["Sign in", "/login"]]} />
        </div>
      </div>
    </header>
  );
}

const PRACTICE_LINKS = [
  ["Chat with an AI tutor", "/#modes"], ["Voice calls", "/#modes"], ["Roleplays and debates", "/#modes"],
  ["Pronunciation practice", "/#modes"], ["How it works", "/#how-it-works"], ["FAQ", "/#faq"],
] as const;

export function SiteFooter() {
  const year = new Date().getFullYear();
  const head = "mb-4 font-display text-base font-bold";
  const item = "text-muted transition-colors hover:text-ink";
  return (
    <footer className="mt-20 bg-surface text-sm sm:mt-28">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-12 px-5 py-16 lg:grid-cols-[1.4fr_1.6fr_1fr_1fr]">
        <div className="col-span-2 sm:col-span-1">
          <Link href="/" className="inline-flex items-center gap-2 rounded-lg" aria-label="TalkMate home">
            <Image src="/logo/logo-mark.png" alt="" width={40} height={40} className="h-10 w-10 object-contain" />
            <span className="font-display text-xl font-extrabold tracking-tight text-ink">TalkMate</span>
          </Link>
          <p className="mt-4 max-w-[34ch] leading-relaxed text-muted">Learn a language by speaking it, with an AI tutor that corrects every message and rates your pronunciation.</p>
          <Link href="/login" className={`${btnPrimary} mt-6`}>Start free</Link>
        </div>

        <nav aria-label="Languages" className="col-span-2 sm:col-span-1">
          <p className={`${head} text-sun-deep`}>Languages</p>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5">
            {LANGUAGE_PAGES.map((l) => (
              <li key={l.slug}><Link href={`/learn/${l.slug}`} className={item}>{l.name}</Link></li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Practice">
          <p className={`${head} text-mint-deep`}>Practice</p>
          <ul className="flex flex-col gap-2.5">
            {PRACTICE_LINKS.map(([label, href]) => <li key={label}><Link href={href} className={item}>{label}</Link></li>)}
          </ul>
        </nav>

        <div>
          <p className={`${head} text-coral-deep`}>Company</p>
          <ul className="flex flex-col gap-2.5">
            <li><Link href="/privacy" className={item}>Privacy policy</Link></li>
            <li><Link href="/login" className={item}>Sign in</Link></li>
            <li><Link href="/learn" className={item}>All languages</Link></li>
            <li><Link href="/guides" className={item}>Speaking guides</Link></li>
          </ul>
          <p className={`${head} mt-8 text-azure-deep`}>Support</p>
          <a href={`mailto:${SUPPORT_EMAIL}`} className={`${item} break-all`}>{SUPPORT_EMAIL}</a>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col gap-3 border-t border-line/10 px-5 py-6 text-xs text-muted md:flex-row md:items-center md:justify-between">
        <p>&copy; {year} TalkMate. AI tutors can make mistakes, so check important information. Photos from Unsplash.</p>
        <p>
          Developed by{" "}
          <a href="https://devaas.tech" target="_blank" rel="noopener" className="font-semibold text-ink underline-offset-4 hover:underline">
            DEVAAS
          </a>
          <span className="sr-only"> (opens in a new tab)</span>, a software studio in Dhaka, Bangladesh
        </p>
      </div>
    </footer>
  );
}

export type Faq = { q: string; a: string };

// <details> keeps every answer in the page's HTML (good for search engines) and needs no JavaScript.
// The shared name makes it an accordion: opening one answer closes the other. Use one FaqList per page.
export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="space-y-3">
      {items.map((f) => (
        <details key={f.q} name="faq" className="faq bubble tail-bl group bg-surface transition-colors open:bg-surface-2 hover:bg-surface-2">
          <summary className="bubble tail-bl flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 font-display text-lg font-semibold leading-snug sm:px-7 [&::-webkit-details-marker]:hidden">
            {f.q}
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-3 transition-[transform,background-color,color] duration-300 group-open:rotate-45 group-open:bg-sun group-open:text-night">
              <Plus size={18} aria-hidden="true" />
            </span>
          </summary>
          <p className="max-w-[70ch] px-5 pb-6 leading-relaxed text-muted sm:px-7">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export const faqJsonLd = (items: Faq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

/** The photo wall: one tile per language. The photo grows into the header of the language's own page. */
export function LanguageWall() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {LANGUAGE_PAGES.map((l, i) => {
        const look = LANGUAGE_LOOK[l.slug];
        return (
          <li key={l.slug} className="reveal">
            <Link href={`/learn/${l.slug}`} className="group relative block aspect-[4/5] sm:aspect-square">
              <ViewTransition name={`language-${l.slug}`} share="morph" default="none">
                <span className={`bubble absolute inset-0 block overflow-hidden bg-surface-2 ${i % 2 ? "tail-br" : "tail-bl"}`}>
                  <Image src={`/site/lang/${l.slug}.jpg`} alt={look.alt} fill sizes="(min-width: 1024px) 17rem, (min-width: 640px) 33vw, 50vw" style={{ objectPosition: look.focus }} className="zoom object-cover" />
                </span>
              </ViewTransition>
              <span className={`swell bubble tail-bl absolute bottom-2 left-2 max-w-[calc(100%-1rem)] px-3 py-2.5 sm:bottom-3 sm:left-3 sm:px-4 sm:py-3 ${TONE[look.tone]}`}>
                <span lang={l.code} dir="auto" className={`block text-left font-display font-extrabold leading-tight md:text-2xl ${helloIn(l).length > 9 ? "text-sm min-[360px]:text-base" : "text-lg sm:text-2xl"}`}>{helloIn(l)}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold">
                  {l.name} <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The big closing call to action. */
export function StartBand({ title, text, photo = "/site/people/wave.jpg", alt = "A man in glasses waving hello in front of a colourful wall", focus = "42% 50%", browse = true }: { title: string; text: string; photo?: string; alt?: string; focus?: string; browse?: boolean }) {
  return (
    <section className="mx-auto max-w-6xl px-5" aria-labelledby="start">
      <div className="reveal bubble tail-br grid items-center gap-8 bg-coral p-4 text-night sm:p-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="px-2 pt-6 sm:px-6 lg:py-10">
          <h2 id="start" className={sectionTitle}>{title}</h2>
          <p className="mt-5 max-w-[42ch] text-pretty text-lg font-medium leading-relaxed">{text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className={btnDark}>Get started free</Link>
            {browse && <Link href="/learn" className={`${btn} border-2 border-night hover:bg-night hover:text-snow focus-visible:outline-night`}>Browse languages</Link>}
          </div>
        </div>
        <div className="bubble tail-bl relative aspect-[5/4] overflow-hidden">
          <Image src={photo} alt={alt} fill sizes="(min-width: 1024px) 34rem, 100vw" style={{ objectPosition: focus }} className="object-cover" />
        </div>
      </div>
    </section>
  );
}

/** The violet band with the speaking guides. */
export function GuideBand({ title, exclude }: { title: string; exclude?: string }) {
  return (
    <section className="my-24 bg-brand-700 py-20 text-snow sm:my-32 sm:py-24" aria-labelledby="guides-title">
      <div className="mx-auto max-w-6xl px-5">
        <h2 id="guides-title" className={sectionTitle}>{title}</h2>
        <GuideLinks exclude={exclude} />
      </div>
    </section>
  );
}

/** Small coloured bubbles, for the end of a page. */
export function LanguageLinks({ exclude }: { exclude?: string }) {
  return (
    <ul className="mt-6 flex flex-wrap gap-2.5">
      {LANGUAGE_PAGES.filter((l) => l.slug !== exclude).map((l) => (
        <li key={l.slug}>
          <Link href={`/learn/${l.slug}`} className={`lift inline-flex min-h-12 items-baseline gap-2 rounded-full rounded-bl-md px-5 py-3 ${TONE[LANGUAGE_LOOK[l.slug].tone]}`}>
            <span className="font-display font-bold">{l.name}</span>
            {l.native !== l.name && <span lang={l.code} className="text-sm font-medium">{l.native}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function GuideLinks({ exclude }: { exclude?: string }) {
  return (
    <ul className="mt-8 grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr))]">
      {GUIDES.filter((g) => g.slug !== exclude).map((g) => {
        const look = guideLook(g.slug);
        return (
          <li key={g.slug} className="reveal">
            <Link href={`/guides/${g.slug}`} className={`lift bubble tail-bl flex h-full flex-col p-3 ${TONE[look.tone]}`}>
              <ViewTransition name={`guide-${g.slug}`} share="morph" default="none">
                <span className="bubble tail-br relative block aspect-[16/10] overflow-hidden">
                  <Image src={look.img} alt={look.alt} fill sizes="(min-width: 1024px) 22rem, 100vw" className="zoom object-cover object-[50%_30%]" />
                </span>
              </ViewTransition>
              <span className="flex flex-1 flex-col p-3 pt-5">
                <span className="text-balance font-display text-xl font-bold leading-tight">{g.title}</span>
                <span className="mt-3 block text-pretty leading-relaxed">{g.description}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
