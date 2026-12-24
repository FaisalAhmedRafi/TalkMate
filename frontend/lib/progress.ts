// Level and streak rules shown on the dashboard. Keep in sync with backend/src/progress/progress.service.ts.
export const XP_PER_LEVEL = 50;
export const STUDY_SECONDS = 180; // practice needed in one day for the streak

export const levelOf = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;
export const levelPercent = (xp: number) => ((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100;
export const xpToNext = (xp: number) => XP_PER_LEVEL - (xp % XP_PER_LEVEL);

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const fmtTime = (seconds: number) => {
  if (seconds < 60) return plural(seconds, "second");
  const m = Math.round(seconds / 60);
  if (m < 60) return plural(m, "minute");
  return `${Math.floor(m / 60)} h ${m % 60} min`;
};
/** 95 -> "1:35" */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
