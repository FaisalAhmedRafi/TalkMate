import { ViewTransition } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { FaqList, GuideBand, LanguageLinks, SiteFooter, SiteHeader, StartBand, btnPrimary, faqJsonLd, pageTitle, sectionTitle, type Faq } from "@/components/marketing/Marketing";
import { SpeakButton, SpeakTile } from "@/components/marketing/Speak";
import { LANGUAGE_LOOK, TONE, helloIn, type Tone } from "@/components/marketing/tones";
import { LANGUAGE_PAGES, languageBySlug } from "@/lib/languages";
import { CONTENT_UPDATED, SITE_URL } from "@/lib/site";

const TIP_TONES: Tone[] = ["violet", "mint", "sun"];

export const dynamicParams = false;
export const generateStaticParams = () => LANGUAGE_PAGES.map((l) => ({ language: l.slug }));

// Next 16: params is a Promise.
type Props = { params: Promise<{ language: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = languageBySlug((await params).language);
  if (!l) return {};
  const title = `Learn ${l.name} Online: AI Tutor and Speaking Practice`;
  const description = `Learn ${l.name} (${l.native}) by speaking. Chat and call an AI ${l.name} tutor, get a correction on every message, rate your pronunciation, and start free.`;
  const url = `/learn/${l.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { url, title, description } };
}

export default async function LanguagePage({ params }: Props) {
  const l = languageBySlug((await params).language);
  if (!l) notFound();
  const english = l.slug === "english";

  const faq: Faq[] = [
    { q: `Can I start learning ${l.name} from zero?`, a: `Yes. Choose the Beginner level and TalkMate keeps its ${l.name} sentences, vocabulary and replies simple, with translations in your own language. You can move to Intermediate or Advanced whenever you are ready.` },
    { q: `How does TalkMate help me speak ${l.name}?`, a: `You talk to an AI tutor by voice or text in Chat Mode, Call Mode and Roleplays. Every message you send gets a correction and an explanation, and in Sentence Mode and Word Mode your pronunciation is rated from 1 to 5.` },
    { q: `What is the hardest part of learning ${l.name}?`, a: l.tricky },
    { q: `Which writing system does ${l.name} use?`, a: `${l.name} is written in: ${l.glance.script}. Direction: ${l.glance.direction.toLowerCase()}. Typical word order: ${l.glance.order.toLowerCase()}.` },
    { q: `Is it free to practise ${l.name}?`, a: "Chat Mode is free for every learner. The other modes (Call, Sentence, Word, Dialogue, Roleplays, Characters, Debates, Photo and Flashcards) need Premium." },
    { q: "Which browser is best for speaking practice?", a: "Speaking practice uses your browser's built-in speech recognition, which works best in Chrome and Edge. You can always type in Chat Mode." },
  ];
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Languages", item: `${SITE_URL}/learn` },
      { "@type": "ListItem", position: 3, name: `Learn ${l.name}`, item: `${SITE_URL}/learn/${l.slug}` },
    ],
  };
  const page = {
    "@context": "https://schema.org", "@type": "WebPage",
    name: `Learn ${l.name} online with an AI tutor`, url: `${SITE_URL}/learn/${l.slug}`,
    inLanguage: "en", about: { "@type": "Thing", name: `${l.name} language` },
    dateModified: CONTENT_UPDATED.toISOString().slice(0, 10),
  };
  const look = LANGUAGE_LOOK[l.slug];
  const wrap = "mx-auto max-w-6xl px-5";

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <JsonLd data={[breadcrumb, page, faqJsonLd(faq)]} />
      <SiteHeader />
      <main>
        <div className={`${wrap} grid gap-10 pt-6 sm:pt-10 lg:grid-cols-[1.08fr_1fr] lg:gap-14`}>
          <div className="lg:self-center lg:py-8">
            <nav aria-label="Breadcrumb" className="text-sm text-muted">
              <Link href="/" className="inline-block py-1.5 underline-offset-4 hover:text-ink hover:underline">Home</Link> / <Link href="/learn" className="inline-block py-1.5 underline-offset-4 hover:text-ink hover:underline">Languages</Link> / <span className="text-ink">{l.name}</span>
            </nav>
            <h1 className={`${pageTitle} mt-5 !leading-[1.08]`}>Learn <span className="said">{l.name}</span> online with an AI tutor</h1>
            <p className="mt-6 max-w-[52ch] text-pretty text-lg leading-relaxed text-muted">{l.intro}</p>
            <p className="mt-4 max-w-[52ch] text-pretty text-lg leading-relaxed text-muted">
              With TalkMate you practise {l.name}{!english && <> (<span lang={l.code}>{l.native}</span>)</>} by talking, not just reading: your AI tutor answers in {l.name}, corrects your
              mistakes and explains them in the language you already speak.
            </p>
            <Link href="/login" className={`${btnPrimary} mt-8`}>Start learning {l.name} free</Link>
          </div>
          <div className="relative aspect-[5/4] sm:aspect-[16/10] lg:aspect-auto lg:h-[36rem]">
            <ViewTransition name={`language-${l.slug}`} share="morph" default="none">
              <div className="bubble tail-br absolute inset-0 overflow-hidden bg-surface-2">
                <Image src={`/site/lang/${l.slug}.jpg`} alt={look.alt} fill loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 34rem, 100vw" style={{ objectPosition: look.focus }} className="object-cover" />
              </div>
            </ViewTransition>
            <SpeakTile text={helloIn(l)} code={l.code} language={l.name} className={`!absolute bottom-4 left-4 min-w-48 max-w-[calc(100%-2rem)] tail-bl sm:bottom-6 sm:left-6 ${TONE[look.tone]}`} textClass="text-3xl sm:text-4xl" />
          </div>
        </div>

        <section className={`${wrap} pt-20 sm:pt-28`} aria-labelledby="glance">
          <div className={`bubble tail-bl p-6 sm:p-10 ${TONE[look.tone]}`}>
            <h2 id="glance" className={sectionTitle}>{l.name} at a glance</h2>
            <dl className="mt-8 grid gap-6 sm:grid-cols-3 sm:gap-8">
              {[["Writing system", l.glance.script], ["Direction", l.glance.direction], ["Typical word order", l.glance.order]].map(([k, v]) => (
                <div key={k}>
                  <dt className="font-medium">{k}</dt>
                  <dd className="mt-1.5 text-balance font-display text-xl font-bold leading-snug sm:text-2xl">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className={`${wrap} pt-20 sm:pt-28`} aria-labelledby="phrases">
          <h2 id="phrases" className={sectionTitle}>{english ? "Useful English phrases" : `Everyday ${l.name} phrases`}</h2>
          <p className="mt-4 max-w-[54ch] text-pretty text-lg leading-relaxed text-muted">Tap a speaker to hear a phrase, then practise it aloud in Sentence Mode and Word Mode to get a pronunciation rating.</p>
          <ul className="mt-8 grid gap-3 sm:mt-10 md:grid-cols-2 md:gap-4">
            {l.phrases.map((p, i) => (
              <li key={p.meaning} className={`reveal bubble flex items-center justify-between gap-4 bg-surface p-5 sm:px-7 sm:py-6 ${i % 2 ? "tail-br" : "tail-bl"}`}>
                <div className="min-w-0">
                  <p lang={l.code} dir="auto" className="text-pretty text-left font-display text-xl font-bold leading-snug sm:text-2xl">{p.text}</p>
                  {!english && p.roman && <p className="mt-1 text-muted">{p.roman}</p>}
                  <p className="mt-1 text-muted">{p.meaning}</p>
                </div>
                <SpeakButton text={p.text} language={l.name} className={TONE[look.tone]} />
              </li>
            ))}
          </ul>
        </section>

        <div className={`${wrap} grid gap-14 pt-20 sm:pt-28 lg:grid-cols-[1fr_1.25fr] lg:gap-16`}>
          <section aria-labelledby="hard">
            <h2 id="hard" className={sectionTitle}>What is hard about {l.name}?</h2>
            <p className="mt-5 max-w-[46ch] text-pretty text-lg leading-relaxed text-muted">{l.tricky}</p>
          </section>
          <section aria-labelledby="tips">
            <h2 id="tips" className="text-balance font-display text-2xl font-bold leading-tight sm:text-3xl">Three tips for learning {l.name}</h2>
            <ul className="mt-6 space-y-3">
              {l.tips.map((t, i) => <li key={t} className={`reveal bubble px-6 py-5 text-pretty text-lg font-medium leading-relaxed ${i % 2 ? "tail-br" : "tail-bl"} ${TONE[TIP_TONES[i % TIP_TONES.length]]}`}>{t}</li>)}
            </ul>
          </section>
        </div>

        <section className={`${wrap} pt-20 sm:pt-28`} aria-labelledby="practise">
          <h2 id="practise" className={sectionTitle}>How you practise {l.name} on TalkMate</h2>
          <dl className="mt-8 grid gap-x-12 gap-y-8 sm:mt-10 sm:grid-cols-2">
            {[
              ["Chat and Call", "Hold a real conversation with an AI tutor and get every message reviewed."],
              ["Sentence and Word Mode", "Learn useful sentences and words, read them aloud and get a pronunciation rating."],
              ["Roleplays and Dialogues", "Rehearse ordering food, asking for directions and other everyday situations."],
              ["Flashcards, Photo and Debates", `Build vocabulary, describe pictures and argue a point in ${l.name}.`],
            ].map(([k, v], i) => (
              <div key={k}>
                <dt className={`font-display text-xl font-bold sm:text-2xl ${["text-sun-deep", "text-mint-deep", "text-coral-deep", "text-azure-deep"][i]}`}>{k}</dt>
                <dd className="mt-2 max-w-[46ch] text-pretty text-lg leading-relaxed text-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${wrap} grid gap-8 pt-20 sm:pt-28 lg:grid-cols-[1fr_1.6fr] lg:gap-14`} aria-labelledby="faq-title">
          <h2 id="faq-title" className={`${sectionTitle} lg:sticky lg:top-28 lg:self-start`}>{l.name} learning questions</h2>
          <FaqList items={faq} />
        </section>

        <GuideBand title="Speaking guides" />

        <StartBand title={`Say something in ${l.name} today.`} text="Create your account and have your first conversation with an AI tutor. Chat Mode stays free." browse={false} />

        <section className={`${wrap} pt-20 sm:pt-28`} aria-labelledby="others">
          <h2 id="others" className="font-display text-2xl font-bold sm:text-3xl">Other languages</h2>
          <LanguageLinks exclude={l.slug} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
