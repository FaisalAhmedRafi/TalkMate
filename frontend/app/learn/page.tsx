import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { GuideBand, LanguageWall, SiteFooter, SiteHeader, StartBand, pageTitle } from "@/components/marketing/Marketing";
import { LANGUAGE_PAGES } from "@/lib/languages";
import { SITE_URL } from "@/lib/site";

const TITLE = "Learn Languages Online with an AI Tutor";
const DESCRIPTION = `Choose from ${LANGUAGE_PAGES.length} languages and practise speaking with an AI tutor that corrects your mistakes and rates your pronunciation.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/learn" },
  openGraph: { url: "/learn", title: TITLE, description: DESCRIPTION },
};

export default function LearnIndex() {
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Languages", item: `${SITE_URL}/learn` },
    ],
  };
  const list = {
    "@context": "https://schema.org", "@type": "ItemList", name: "Languages you can learn with TalkMate",
    itemListElement: LANGUAGE_PAGES.map((l, i) => ({ "@type": "ListItem", position: i + 1, name: `Learn ${l.name}`, url: `${SITE_URL}/learn/${l.slug}` })),
  };
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <JsonLd data={[breadcrumb, list]} />
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-6xl px-5 pt-10 sm:pt-16">
          <h1 className={`${pageTitle} max-w-[18ch] !leading-[1.08]`}>Learn languages <span className="said">online</span> with an AI tutor</h1>
          <div className="mt-6 grid gap-4 text-pretty text-lg leading-relaxed text-muted lg:grid-cols-2 lg:gap-12">
            <p>{DESCRIPTION}</p>
            <p>
              Every language has Beginner, Intermediate and Advanced levels, with each correction in the language you already speak. Pick one to see
              its writing system, everyday phrases and tips.
            </p>
          </div>
          <div className="mt-10 sm:mt-14"><LanguageWall /></div>
        </div>
        <GuideBand title="Speaking guides" />
        <StartBand title="Pick one and start talking." text="Create your account, choose a language and level, and say hello to your AI tutor. All ten modes are free." browse={false} />
      </main>
      <SiteFooter />
    </div>
  );
}
