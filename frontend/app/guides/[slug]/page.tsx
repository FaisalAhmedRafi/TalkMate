import { ViewTransition } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { GuideBand, LanguageLinks, SiteFooter, SiteHeader, StartBand } from "@/components/marketing/Marketing";
import { TONE, guideLook } from "@/components/marketing/tones";
import { GUIDES, guideBySlug } from "@/lib/guides";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map((g) => ({ slug: g.slug }));

// Next 16: params is a Promise.
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  if (!g) return {};
  const url = `/guides/${g.slug}`;
  return {
    title: g.title, description: g.description, alternates: { canonical: url },
    openGraph: { type: "article", url, title: g.title, description: g.description, publishedTime: g.published, modifiedTime: g.updated },
  };
}

export default async function GuidePage({ params }: Props) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();

  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/guides` },
      { "@type": "ListItem", position: 3, name: g.title, item: `${SITE_URL}/guides/${g.slug}` },
    ],
  };
  const article = {
    "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description,
    datePublished: g.published, dateModified: g.updated, inLanguage: "en",
    mainEntityOfPage: `${SITE_URL}/guides/${g.slug}`,
    author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/logo/talkmate.png` } },
  };

  const look = guideLook(g.slug);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <JsonLd data={[breadcrumb, article]} />
      <SiteHeader />
      <main>
        <article className="mx-auto max-w-6xl px-5 pt-6 sm:pt-10">
          <div className={`bubble tail-bl grid items-center gap-6 p-4 sm:p-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10 ${TONE[look.tone]}`}>
            <div className="px-2 pt-3 sm:px-4 lg:py-8">
              <nav aria-label="Breadcrumb" className="text-sm font-medium">
                <Link href="/" className="inline-block py-1.5 underline underline-offset-4 hover:no-underline focus-visible:outline-night">Home</Link> / <Link href="/guides" className="inline-block py-1.5 underline underline-offset-4 hover:no-underline focus-visible:outline-night">Guides</Link>
              </nav>
              <h1 className="mt-5 text-balance font-display text-[clamp(2rem,1.1rem+3vw,3.25rem)] font-extrabold leading-[1.08] tracking-[-0.03em]">{g.title}</h1>
              <p className="mt-5 font-medium">Updated <time dateTime={g.updated}>{new Date(g.updated).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time></p>
            </div>
            <ViewTransition name={`guide-${g.slug}`} share="morph" default="none">
              <div className="bubble tail-br relative aspect-[16/10] overflow-hidden lg:aspect-[5/4]">
                <Image src={look.img} alt={look.alt} fill loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 32rem, 100vw" className="object-cover object-[50%_30%]" />
              </div>
            </ViewTransition>
          </div>

          <div className="mx-auto max-w-[42rem] pt-12 sm:pt-16">
            <p className="text-pretty text-xl font-medium leading-relaxed sm:text-[1.375rem]">{g.intro}</p>
            {g.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="mt-14 text-balance font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{s.heading}</h2>
                {s.paragraphs.map((t) => <p key={t} className="mt-4 text-pretty text-lg leading-relaxed text-muted">{t}</p>)}
              </section>
            ))}
          </div>
        </article>

        <GuideBand title="More guides" exclude={g.slug} />

        <StartBand title="Practise speaking with TalkMate." text="Chat with an AI tutor that corrects every message and rates your pronunciation. All ten modes are free." browse={false} />

        <section className="mx-auto max-w-6xl px-5 pt-20 sm:pt-28" aria-labelledby="choose">
          <h2 id="choose" className="font-display text-2xl font-bold sm:text-3xl">Choose a language</h2>
          <LanguageLinks />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
