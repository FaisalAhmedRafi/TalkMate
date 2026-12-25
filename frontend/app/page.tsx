import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, Star, Volume2 } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { AuthRedirect } from "@/components/marketing/AuthRedirect";
import { FaqList, GuideBand, LanguageWall, SiteFooter, SiteHeader, StartBand, btnGhost, btnPrimary, faqJsonLd, pageTitle, sectionTitle, type Faq } from "@/components/marketing/Marketing";
import { SpeakTile } from "@/components/marketing/Speak";
import { TONE, helloIn, language, type Tone } from "@/components/marketing/tones";
import { MODES, type ModeId } from "@/lib/modes";
import { LANGUAGE_PAGES } from "@/lib/languages";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

const STEPS: { title: string; text: string; tone: Tone; demo: ReactNode }[] = [
  { title: "Pick your language and level", tone: "violet", text: "Choose from 12 languages and a Beginner, Intermediate or Advanced level. Translations and explanations come in the language you already speak.", demo: <SetupDemo /> },
  { title: "Speak or type with your tutor", tone: "coral", text: "Chat, make a voice call, act out a real-life scene or argue a point. Every message comes back with a correction and a short reason.", demo: <ChatDemo /> },
  { title: "See exactly what to fix", tone: "mint", text: "Read a sentence aloud and each word is checked, with a rating from 1 to 5 and a tip. Your streak and XP grow as you practise.", demo: <RatingDemo /> },
];

// The ten modes, in the order the page shows them (titles and pictures come from MODES). "photo" tiles are two columns wide.
const TILES: { id: ModeId; text: string; tone: Tone; photo?: string; focus?: string; size?: string }[] = [
  { id: "chat", tone: "violet", text: "Write or talk about anything, and see a correction beside each message.", photo: "/site/people/highfive.jpg", focus: "50% 62%", size: "lg:row-span-2 aspect-[4/5] sm:aspect-[16/11] lg:aspect-auto" },
  { id: "call", tone: "sun", text: "A voice-only call. Your tutor talks, you answer out loud.", photo: "/site/people/phone.jpg", focus: "70% 30%", size: "aspect-[5/4] sm:aspect-[16/8] lg:aspect-auto" },
  { id: "roleplay", tone: "coral", text: "Order a coffee, check in at the airport, meet a new coworker." },
  { id: "characters", tone: "mint", text: "Talk to Cleopatra, Sherlock Holmes or Albert Einstein." },
  { id: "photo", tone: "coral", text: "Describe a picture and get a score, corrections and a better version.", photo: "/photo/7.jpg", focus: "50% 20%", size: "aspect-[5/4] sm:aspect-[16/8] lg:aspect-auto" },
  { id: "debate", tone: "azure", text: "Pick a side. Your tutor argues the other one." },
  { id: "sentence", tone: "blush", text: "Listen to a sentence, read it aloud and get it rated." },
  { id: "word", tone: "sun", text: "Learn one word with a picture, then say it in short sentences." },
  { id: "dialogue", tone: "violet", text: "Your partner says a line and you read your answer aloud." },
];

const modeOf = (id: ModeId) => MODES.find((m) => m.id === id)!;

const FAQ: Faq[] = [
  { q: "What is TalkMate?", a: "TalkMate is an AI language tutor that runs in your browser. You chat, call and role-play with the tutor, and it corrects your messages, explains the corrections and rates your pronunciation." },
  { q: "Which languages can I learn?", a: `You can practise ${LANGUAGE_PAGES.map((l) => l.name).join(", ")}. Each one has Beginner, Intermediate and Advanced levels, and you can read the feedback in your own language.` },
  { q: "Is TalkMate free?", a: "Chat Mode is free for every learner. The other modes (Call, Sentence, Word, Dialogue, Roleplays, Characters, Debates, Photo and Flashcards) need Premium." },
  { q: "Do I need to speak out loud?", a: "No. In Chat Mode you can type. Speaking practice uses your browser's built-in speech recognition, which works best in Chrome and Edge." },
  { q: "How does the pronunciation rating work?", a: "In Sentence Mode and Word Mode you read a sentence aloud. TalkMate compares what your browser heard with the sentence, word by word, and gives a rating from 1 to 5 with a tip." },
  { q: "Can a complete beginner use it?", a: "Yes. Pick the Beginner level and the tutor keeps its sentences short and simple, with translations in your own language. Move up whenever you feel ready." },
];

export default function Home() {
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/logo/logo-mark.png` },
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
    {
      "@context": "https://schema.org", "@type": "SoftwareApplication", name: SITE_NAME, url: SITE_URL,
      applicationCategory: "EducationalApplication", operatingSystem: "Web", description: SITE_DESCRIPTION,
      inLanguage: "en", offers: { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Chat Mode is free" },
    },
    faqJsonLd(FAQ),
  ];

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas text-ink">
      <AuthRedirect />
      <JsonLd data={jsonLd} />
      <SiteHeader />
      <main>
        <section className="relative overflow-clip">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-8 sm:pt-12 lg:min-h-[min(47rem,calc(100svh-4.5rem))] lg:grid-cols-[1.08fr_1fr] lg:gap-12 lg:pt-0">
            <div className="lg:self-center lg:py-14">
              <h1 className={`${pageTitle} !leading-[1.08]`}>
                Learn a language by <span className="said">speaking it</span> with an AI tutor.
              </h1>
              <p className="mt-6 max-w-[46ch] text-pretty text-lg leading-relaxed text-muted">
                A patient AI tutor that chats, calls and role-plays with you, corrects every message and rates your pronunciation. Right in your browser.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/login" className={btnPrimary}>Start practising free</Link>
                <a href="#how-it-works" className={btnGhost}>See how it works</a>
              </div>
              <p className="mt-8 flex items-center gap-2.5 text-muted"><Volume2 size={20} aria-hidden="true" className="shrink-0 text-sun-deep" /> Tap a greeting to hear it spoken.</p>
            </div>
            <Mosaic />
          </div>
        </section>

        {/* The twelve languages in their own scripts, moving with the scroll. The language wall below has the same names as links. */}
        <div aria-hidden="true" className="relative z-10 -mt-6 overflow-clip py-8">
          <div className="-mx-4 -rotate-2 bg-sun py-4 text-night sm:py-5">
            <p className="ribbon flex w-max items-center gap-6 whitespace-nowrap font-display text-2xl font-extrabold sm:gap-9 sm:text-4xl">
              {[...LANGUAGE_PAGES, ...LANGUAGE_PAGES].map((l, i) => (
                <span key={i} className="flex items-center gap-6 sm:gap-9">
                  <span lang={l.code}>{l.native}</span>
                  <span className="h-3.5 w-3.5 rounded-full rounded-bl-none bg-night sm:h-4 sm:w-4" />
                </span>
              ))}
            </p>
          </div>
        </div>

        <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-16 sm:pt-24" aria-labelledby="how">
          <h2 id="how" className={sectionTitle}>How TalkMate works</h2>
          <p className="mt-4 max-w-[50ch] text-pretty text-lg leading-relaxed text-muted">Speak more, and know exactly what to fix. Most sessions follow the same three steps.</p>
          <ol className="stack mt-10 flex flex-col gap-4 sm:mt-12">
            {STEPS.map(({ title, text, tone, demo }, i) => (
              <li key={title} style={{ "--i": i } as CSSProperties}>
                <div className={`bubble grid gap-8 p-4 sm:p-6 lg:min-h-[27rem] lg:grid-cols-2 lg:gap-12 ${i % 2 ? "tail-br" : "tail-bl"} ${TONE[tone]}`}>
                  <div className="self-center px-2 pt-4 sm:px-6 lg:pt-0">
                    <h3 className="text-balance text-[clamp(1.75rem,1rem+2.4vw,2.75rem)] font-extrabold leading-[1.08] tracking-[-0.025em]">{title}</h3>
                    <p className="mt-4 max-w-[42ch] text-pretty text-lg leading-relaxed">{text}</p>
                  </div>
                  <div aria-hidden="true" className="bubble tail-tr flex items-center bg-canvas p-5 text-ink sm:p-10">{demo}</div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="modes" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:pt-32" aria-labelledby="modes-title">
          <h2 id="modes-title" className={sectionTitle}>Ten ways to practise speaking</h2>
          <p className="mt-4 max-w-[54ch] text-pretty text-lg leading-relaxed text-muted">Jump straight into a conversation, or build up the words and sentences first. Chat Mode is free for everyone.</p>
          <ul className="mt-10 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:auto-rows-[19rem] lg:grid-cols-4">
            {TILES.map(({ id, text, tone, photo, focus, size }, i) => {
              const m = modeOf(id);
              const label = (
                <>
                  <h3 className="flex flex-wrap items-center gap-2 text-lg font-extrabold leading-tight sm:text-xl">
                    {m.title}
                    {!m.premium && <span className="rounded-full bg-sun px-2.5 py-0.5 font-sans text-xs font-bold tracking-normal text-night">Free</span>}
                  </h3>
                  <p className="mt-1.5 text-pretty text-sm font-medium leading-snug sm:text-[0.9375rem]">{text}</p>
                </>
              );
              return photo ? (
                <li key={id} className={`reveal bubble relative col-span-2 overflow-hidden bg-surface-2 ${i % 2 ? "tail-br" : "tail-bl"} ${size}`}>
                  <Image src={photo} alt={`${m.title} for language learning`} fill sizes="(min-width: 1024px) 35rem, 100vw" style={{ objectPosition: focus }} className="object-cover" />
                  <div className={`bubble tail-bl absolute bottom-3 left-3 max-w-[min(21rem,calc(100%-1.5rem))] px-5 py-4 ${TONE[tone]}`}>{label}</div>
                </li>
              ) : (
                <li key={id} className={`reveal bubble flex flex-col gap-4 p-2.5 sm:p-3 ${i % 2 ? "tail-br" : "tail-bl"} ${TONE[tone]}`}>
                  <span className="bubble tail-tr relative block min-h-24 flex-1 overflow-hidden">
                    <Image src={m.image} alt={`${m.title} for language learning`} fill sizes="(min-width: 1024px) 17rem, 50vw" className="object-cover" />
                  </span>
                  <div className="px-2 pb-2">{label}</div>
                </li>
              );
            })}
            <li className={`reveal bubble tail-br col-span-2 grid items-center gap-6 overflow-hidden p-5 sm:grid-cols-2 sm:p-7 ${TONE.azure}`}>
              <div>
                <h3 className="text-lg font-extrabold leading-tight sm:text-xl">{modeOf("flashcards").title}</h3>
                <p className="mt-1.5 text-pretty text-sm font-medium leading-snug sm:text-[0.9375rem]">Learn words by topic. The ones you miss come back in a daily review.</p>
              </div>
              <CardFan />
            </li>
          </ul>
          <Link href="/login" className={`${btnPrimary} mt-8`}>Try Chat Mode free <ArrowRight size={18} aria-hidden="true" /></Link>
        </section>

        <section className="mx-auto max-w-6xl px-5 pt-24 sm:pt-32" aria-labelledby="languages">
          <h2 id="languages" className={sectionTitle}>Say hello in {LANGUAGE_PAGES.length} languages</h2>
          <p className="mb-10 mt-4 max-w-[54ch] text-pretty text-lg leading-relaxed text-muted sm:mb-12">
            Every language has Beginner, Intermediate and Advanced levels, with feedback in the language you already speak.
          </p>
          <LanguageWall />
        </section>

        <GuideBand title="Learn how to practise speaking" />

        <section id="faq" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-5 pb-24 sm:pb-32 lg:grid-cols-[1fr_1.6fr] lg:gap-14" aria-labelledby="faq-title">
          <h2 id="faq-title" className={`${sectionTitle} lg:sticky lg:top-28 lg:self-start`}>Frequently asked questions</h2>
          <FaqList items={FAQ} />
        </section>

        <StartBand title="Say your first sentence today." text="Create your account and have your first conversation with Emma, Kai, Nina or Niko. Chat Mode stays free." />
      </main>
      <SiteFooter />
    </div>
  );
}

/* The hero's wall of speech bubbles: photos and greetings in three columns that move at their own speed while scrolling. */

const column = "drift flex flex-col gap-3 sm:gap-4";

// "later" bubbles are cut off below the hero's edge until lg, so they are hidden there: the keyboard must not reach them.
function Hello({ slug, tone, i, className, later }: { slug: string; tone: Tone; i: number; className: string; later?: boolean }) {
  const l = language(slug);
  return (
    <div className={`pop shrink-0 ${later ? "max-lg:invisible" : ""}`} style={{ "--i": i } as CSSProperties}>
      <SpeakTile text={helloIn(l)} code={l.code} language={l.name} className={`h-32 w-full sm:h-36 ${className} ${TONE[tone]}`} textClass="text-xl min-[360px]:text-2xl lg:text-xl xl:text-[1.75rem] 2xl:text-[2rem]" />
    </div>
  );
}

// "later" photos start out of view (or in the column phones hide), so they load lazily.
function Shot({ src, i, className, focus, first, later }: { src: string; i: number; className: string; focus?: string; first?: boolean; later?: boolean }) {
  return (
    <div className={`pop bubble relative shrink-0 overflow-hidden bg-surface-2 ${className}`} style={{ "--i": i } as CSSProperties}>
      <Image src={`/site/${src}.jpg`} alt="" fill loading={later ? "lazy" : "eager"} fetchPriority={first ? "high" : "auto"} sizes="(min-width: 1024px) 19rem, (min-width: 640px) 33vw, 50vw" style={{ objectPosition: focus }} className="object-cover" />
    </div>
  );
}

function Mosaic() {
  return (
    <div className="relative -mx-5 h-[27rem] overflow-clip px-3 sm:h-[34rem] lg:mx-0 lg:h-auto lg:w-[calc(100%+max(1.25rem,(100vw-72rem)/2+1.25rem))] lg:px-0">
      <div className="absolute inset-x-3 top-0 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:inset-x-0">
        <div className={`${column} -mt-24`} style={{ "--drift": "-3.5rem" } as CSSProperties}>
          <Shot src="lang/arabic" i={0} className="tail-bl h-40" />
          <Hello slug="spanish" tone="coral" i={2} className="tail-br" />
          <Shot src="people/duo" i={4} className="tail-bl h-64 sm:h-80" focus="50% 60%" first />
          <Hello later slug="italian" tone="mint" i={6} className="tail-tr" />
          <Shot later src="lang/korean" i={8} className="tail-tl h-56" focus="50% 40%" />
        </div>
        <div className={`${column} pt-3 sm:pt-4`} style={{ "--drift": "-8rem" } as CSSProperties}>
          <Shot src="people/wink" i={1} className="tail-br h-48 sm:h-60" focus="50% 30%" />
          <Hello slug="japanese" tone="violet" i={3} className="tail-bl" />
          <Shot src="lang/french" i={5} className="tail-tr h-48 sm:h-56" focus="50% 45%" />
          <Hello later slug="bengali" tone="sun" i={7} className="tail-tl" />
          <Shot later src="lang/hindi" i={9} className="tail-bl h-60" />
        </div>
        <div className={`${column} -mt-16 hidden sm:flex`} style={{ "--drift": "-2rem" } as CSSProperties}>
          <Shot later src="lang/japanese" i={2} className="tail-tr h-52" />
          <Hello slug="french" tone="blush" i={4} className="tail-bl" />
          <Shot later src="people/smile" i={6} className="tail-tl h-64" focus="57% 20%" />
          <Hello later slug="hindi" tone="azure" i={8} className="tail-br" />
          <Shot later src="lang/italian" i={9} className="tail-bl h-56" />
        </div>
      </div>
    </div>
  );
}

function CardFan() {
  const card = "bubble tail-bl absolute grid h-32 w-24 place-items-center p-2 text-center font-display text-base font-extrabold leading-tight shadow-card";
  return (
    <div aria-hidden="true" lang="es" className="relative mx-auto h-36 w-64">
      <span className={`${card} left-0 top-3 -rotate-6 bg-coral`}>el café</span>
      <span className={`${card} right-0 top-3 rotate-6 bg-mint`}>el tren</span>
      <span className={`${card} left-20 top-0 bg-ink text-canvas`}>la playa</span>
    </div>
  );
}

/* The three pictures in "How TalkMate works": small copies of real screens. The text beside each one says the same thing. */

function SetupDemo() {
  const field = "flex items-center justify-between rounded-xl bg-surface-3 px-4 py-3 font-semibold";
  return (
    <div className="w-full text-sm">
      <p className="mb-2 text-muted">I want to learn</p>
      <p className={field}>Spanish <ChevronDown size={18} className="text-muted" /></p>
      <p className="mb-2 mt-4 text-muted">Explain things in</p>
      <p className={field}>English <ChevronDown size={18} className="text-muted" /></p>
      <p className="mb-2 mt-4 text-muted">My level</p>
      <p className="grid grid-cols-3 gap-1 rounded-xl bg-surface-3 p-1 text-center text-xs font-semibold">
        <span className="rounded-lg bg-brand-600 py-2.5 text-snow">Beginner</span>
        <span className="py-2.5 text-muted">Intermediate</span>
        <span className="py-2.5 text-muted">Advanced</span>
      </p>
    </div>
  );
}

function ChatDemo() {
  const said = "max-w-[88%] rounded-2xl px-4 py-3 leading-snug";
  return (
    <div lang="es" className="flex w-full flex-col gap-2.5">
      <p className={`${said} self-start rounded-bl-md bg-surface-3`}>¡Hola! ¿Qué hiciste el fin de semana?</p>
      <p className={`${said} self-end rounded-br-md bg-brand-600 text-snow`}>Fui a la playa con mis amigo.</p>
      <div className={`${said} self-end rounded-tr-md bg-sun text-night`}>
        <p className="font-semibold">Fui a la playa con mis <span className="underline decoration-2 underline-offset-4">amigos</span>.</p>
        <p lang="en" className="mt-1 text-sm">&ldquo;Mis&rdquo; is plural, so the noun has to be plural too.</p>
      </div>
      <p className={`${said} self-start rounded-bl-md bg-surface-3`}>¡Qué bien! ¿Nadaste en el mar?</p>
    </div>
  );
}

const WAVE = [22, 38, 60, 44, 78, 100, 70, 48, 86, 62, 34, 54, 92, 72, 40, 66, 96, 58, 30, 50, 74, 46, 28, 18];

function RatingDemo() {
  return (
    <div className="w-full">
      <div className="mb-6 flex h-14 items-center justify-between">
        {WAVE.map((h, i) => <span key={i} style={{ height: `${h}%` }} className="wave-bar w-1.5 rounded-full bg-mint" />)}
      </div>
      <p lang="es" className="text-balance font-display text-2xl font-bold leading-snug text-mint-deep sm:text-3xl">
        Quiero un café con <span className="text-coral-deep underline decoration-2 underline-offset-4">leche</span>
      </p>
      <p className="mt-4 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={22} className={n <= 4 ? "fill-sun text-sun-deep" : "text-subtle"} />)}
        <span className="ml-2 font-semibold">4/5</span>
      </p>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        We heard &ldquo;quiero un café con noche&rdquo;. Say <span lang="es" className="font-semibold text-ink">leche</span> in two short beats, le-che, with the ch of &ldquo;cheese&rdquo;.
      </p>
    </div>
  );
}
