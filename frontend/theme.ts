// TalkMate's colours: [dark, light] for every token, as RGB triplets so Tailwind can add opacity (bg-surface/80).
// tailwind.config.ts turns this table into CSS variables; use the names in classes (bg-surface, text-muted), never hex values.
export const PALETTE = {
  canvas: ["14 15 24", "247 246 254"], // page background
  surface: ["23 24 36", "255 255 255"], // cards, panels
  "surface-2": ["31 32 47", "239 237 251"], // raised: inputs, hovered rows, chat bubbles
  "surface-3": ["43 45 64", "225 221 245"], // pressed, selected chips
  line: ["255 255 255", "32 26 72"], // hairlines and soft overlays, always with opacity: border-line/10, bg-line/5
  "line-strong": ["255 255 255", "32 26 72"],
  ink: ["238 238 246", "23 21 42"], // primary text
  muted: ["163 165 186", "82 79 110"], // secondary text
  subtle: ["116 118 140", "101 98 130"], // hints, captions
  thumb: ["43 45 64", "143 138 176"], // scrollbars

  // The same in both themes: text and details on the vivid blocks, on photos and on violet.
  night: ["14 15 24", "14 15 24"],
  snow: ["238 238 246", "255 255 255"],

  // Violet. 500-700 are fills (with text-snow); 100-400 are text on the page; 800 and 900 are tinted backgrounds.
  "brand-100": ["233 229 255", "46 28 120"],
  "brand-200": ["210 201 255", "62 40 156"],
  "brand-300": ["184 170 255", "80 53 194"],
  "brand-400": ["152 131 255", "98 70 224"],
  "brand-500": ["124 98 250", "112 84 240"],
  "brand-600": ["105 76 236", "105 76 236"],
  "brand-700": ["87 59 204", "87 59 204"],
  "brand-800": ["66 45 156", "203 193 255"],
  "brand-900": ["40 30 92", "236 232 255"],

  accent: ["246 185 76", "132 82 0"],
  "accent-soft": ["72 56 30", "255 240 206"],
  success: ["52 199 133", "6 107 67"],
  warning: ["246 185 76", "132 82 0"],
  danger: ["244 98 112", "196 28 58"],

  // Vivid fills, the same in both themes: always with text-night.
  coral: ["255 112 92", "255 112 92"],
  sun: ["255 206 64", "255 206 64"],
  mint: ["72 222 168", "72 222 168"],
  azure: ["88 190 255", "88 190 255"],
  blush: ["255 140 198", "255 140 198"],
  // The same colours as text, borders, icons and chart bars on the page itself.
  "coral-deep": ["255 112 92", "184 48 26"],
  "sun-deep": ["255 206 64", "134 86 0"],
  "mint-deep": ["72 222 168", "6 116 79"],
  "azure-deep": ["88 190 255", "0 96 162"],
  "blush-deep": ["255 140 198", "178 34 112"],
} as const satisfies Record<string, readonly [dark: string, light: string]>;

export type Theme = "dark" | "light";

/** The table as CSS variables for one theme, with the values that are not colours. */
export const themeVars = (theme: Theme): Record<string, string> => ({
  "color-scheme": theme,
  ...Object.fromEntries(Object.entries(PALETTE).map(([name, pair]) => [`--${name}`, pair[theme === "dark" ? 0 : 1]])),
  "--scrim": theme === "dark" ? "0.75" : "0.45", // how dark the page gets behind a pop-up
  "--shadow-card": theme === "dark" ? "0 1px 0 rgb(255 255 255 / 0.04) inset, 0 12px 32px -16px rgb(0 0 0 / 0.6)" : "0 12px 28px -14px rgb(38 26 104 / 0.35)",
  "--shadow-pop": theme === "dark" ? "0 24px 48px -12px rgb(0 0 0 / 0.7)" : "0 24px 48px -12px rgb(38 26 104 / 0.35)",
});

/** The page background as a CSS colour: the colour of the browser's own bar on phones. */
export const pageColor = (theme: Theme) => `rgb(${PALETTE.canvas[theme === "dark" ? 0 : 1].replaceAll(" ", ", ")})`;

// The choice made with the switch, kept in this browser: "light", "dark" or nothing (follow the device). See lib/theme.ts.
export const THEME_KEY = "talkmate-theme";

/** Runs at the start of <body>, before the first paint, so a saved choice never flashes the other theme. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
