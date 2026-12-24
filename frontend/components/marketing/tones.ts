import { LANGUAGE_PAGES, type LanguagePage } from "@/lib/languages";

// The vivid blocks of the public site. Each tone brings its own readable text colour.
export type Tone = "violet" | "coral" | "sun" | "mint" | "azure" | "blush";
export const TONE: Record<Tone, string> = {
  violet: "bg-brand-600 text-ink",
  coral: "bg-coral text-canvas",
  sun: "bg-sun text-canvas",
  mint: "bg-mint text-canvas",
  azure: "bg-azure text-canvas",
  blush: "bg-blush text-canvas",
};

// Photo (public/site/lang/<slug>.jpg) and colour of each language. Sources: docs/photo-credits.md.
export const LANGUAGE_LOOK: Record<string, { tone: Tone; alt: string; focus?: string }> = {
  spanish: { tone: "coral", alt: "Yellow and orange balconies with flowers in Cartagena, Colombia" },
  french: { tone: "blush", alt: "Café tables under pink blossom in Paris" },
  german: { tone: "sun", alt: "Pastel and half-timbered houses in Germany", focus: "50% 70%" },
  italian: { tone: "mint", alt: "Orange, purple and turquoise houses on a canal in Burano" },
  chinese: { tone: "azure", alt: "The Shanghai skyline lit up at night" },
  japanese: { tone: "violet", alt: "A crowded neon street in Tokyo" },
  korean: { tone: "sun", alt: "Neon signs over a busy street in Seoul", focus: "50% 40%" },
  hindi: { tone: "azure", alt: "Decorated horses passing the Hawa Mahal in Jaipur" },
  bengali: { tone: "mint", alt: "A rickshaw under green trees in Dhaka" },
  english: { tone: "coral", alt: "A red double-decker bus in London" },
  russian: { tone: "blush", alt: "The painted domes of Saint Basil's Cathedral in Moscow" },
  arabic: { tone: "sun", alt: "Blue painted steps lined with baskets in Chefchaouen, Morocco" },
};

// The photo beside each guide.
export const GUIDE_LOOK: Record<string, { tone: Tone; img: string; alt: string }> = {
  "practise-speaking-a-language-alone": { tone: "azure", img: "/site/people/videocall.jpg", alt: "A woman with earphones waving at her laptop" },
  "improve-your-pronunciation-in-a-new-language": { tone: "blush", img: "/site/people/lookup.jpg", alt: "A smiling woman in front of a purple wall" },
  "30-day-speaking-plan-for-beginners": { tone: "sun", img: "/site/people/overalls.jpg", alt: "A smiling woman in dungarees in front of a pink wall" },
};
export const guideLook = (slug: string) => GUIDE_LOOK[slug] ?? { tone: "violet" as Tone, img: "/site/people/highfive.jpg", alt: "Friends laughing over a cup of tea" };

export const helloIn = (l: LanguagePage) => l.phrases.find((p) => p.meaning === "Hello")?.text ?? "Hello";
export const language = (slug: string) => LANGUAGE_PAGES.find((l) => l.slug === slug)!;
