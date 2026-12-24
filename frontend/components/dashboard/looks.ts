import type { Tone } from "@/components/marketing/tones";
import type { ModeId } from "@/lib/modes";

// Every dashboard tab owns one colour: its navigation pill and its page header share it.
export const TAB_TONE: Record<string, Tone> = {
  home: "violet", learn: "mint", courses: "azure", explore: "coral", progress: "sun", account: "blush",
};

// Every mode owns one colour, the same on Home, Learn and Explore. "photo" replaces the small mode picture on wide tiles.
export const MODE_LOOK: Record<ModeId, { tone: Tone; photo?: string; focus?: string }> = {
  chat: { tone: "violet", photo: "/site/people/highfive.jpg", focus: "50% 62%" },
  call: { tone: "sun" },
  sentence: { tone: "blush" },
  word: { tone: "azure" },
  dialogue: { tone: "mint" },
  roleplay: { tone: "coral" },
  characters: { tone: "sun" },
  debate: { tone: "azure" },
  photo: { tone: "coral", photo: "/photo/7.jpg", focus: "50% 20%" },
  flashcards: { tone: "mint" },
};

// Medal of each level tier.
export const TIERS = [
  { min: 1, name: "Starter", medal: "from-zinc-300 to-zinc-600" },
  { min: 3, name: "Bronze", medal: "from-orange-300 to-orange-700" },
  { min: 6, name: "Silver", medal: "from-slate-200 to-slate-500" },
  { min: 10, name: "Gold", medal: "from-yellow-200 to-yellow-600" },
  { min: 15, name: "Platinum", medal: "from-cyan-200 to-sky-500" },
];
export const tierOf = (level: number) => [...TIERS].reverse().find((t) => level >= t.min) ?? TIERS[0];
