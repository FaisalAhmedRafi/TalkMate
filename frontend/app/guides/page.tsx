import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { GuideLinks, SiteFooter, SiteHeader, StartBand, pageTitle } from "@/components/marketing/Marketing";
import { SITE_URL } from "@/lib/site";

const TITLE = "Language Speaking Guides";
const DESCRIPTION = "Practical guides to speaking a new language: how to practise alone, improve pronunciation and follow a simple 30-day plan.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/guides" },
  openGraph: { url: "/guides", title: TITLE, description: DESCRIPTION },
};

export default function GuidesIndex() {
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/guides` },
    ],
  };
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <JsonLd data={breadcrumb} />
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:pb-32 sm:pt-16">
          <h1 className={`${pageTitle} !leading-[1.08]`}>Language <span className="said">speaking</span> guides</h1>
          <p className="mt-6 max-w-[54ch] text-pretty text-lg leading-relaxed text-muted">{DESCRIPTION}</p>
          <GuideLinks />
        </div>
        <StartBand title="Now try it out loud." text="Put a guide to work: have a conversation with an AI tutor that corrects every message. All ten modes are free." />
      </main>
      <SiteFooter />
    </div>
  );
}
