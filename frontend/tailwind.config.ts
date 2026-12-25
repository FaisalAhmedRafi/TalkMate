import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import { themeVars } from "./theme";

// Colours are semantic tokens: their dark and light values are in theme.ts, and the plugin below makes them CSS variables.
// Use these names (bg-surface, text-muted, border-line, bg-brand-600 ...) instead of hex values.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const vivid = (name: string) => ({ DEFAULT: v(name), deep: v(`${name}-deep`) }); // the fill, and the same colour as text on the page

// The light theme applies when the device asks for it, unless the learner chose one here (data-theme on <html>, see lib/theme.ts).
const DEVICE_LIGHT = "@media (prefers-color-scheme: light)";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: v("canvas"),
        surface: { DEFAULT: v("surface"), 2: v("surface-2"), 3: v("surface-3") },
        line: { DEFAULT: v("line"), strong: v("line-strong") },
        ink: v("ink"),
        muted: v("muted"),
        subtle: v("subtle"),
        night: v("night"), snow: v("snow"), // text on vivid blocks and on violet: the same in both themes
        brand: {
          100: v("brand-100"), 200: v("brand-200"), 300: v("brand-300"), 400: v("brand-400"),
          500: v("brand-500"), 600: v("brand-600"), 700: v("brand-700"), 800: v("brand-800"), 900: v("brand-900"),
        },
        accent: { DEFAULT: v("accent"), soft: v("accent-soft") },
        success: v("success"),
        warning: v("warning"),
        danger: v("danger"),
        coral: vivid("coral"), sun: vivid("sun"), mint: vivid("mint"), azure: vivid("azure"), blush: vivid("blush"),
      },
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: { card: "1rem", control: "0.75rem" },
      boxShadow: { card: "var(--shadow-card)", pop: "var(--shadow-pop)" },
      transitionTimingFunction: { out: "cubic-bezier(0.22, 1, 0.36, 1)" },
    },
  },
  plugins: [
    plugin(({ addBase, addVariant }) => {
      const light = themeVars("light"), dark = themeVars("dark");
      addBase({
        ":root": dark,
        [DEVICE_LIGHT]: { ':root:not([data-theme="dark"])': light },
        ':root[data-theme="light"]': light,
        // A part of a page that keeps one theme whatever the page does. Set its own background and text colour too.
        ".theme-dark": dark,
        ".theme-light": light,
      });
      // light:hidden and the like, for the few things a colour cannot express.
      addVariant("light", [`${DEVICE_LIGHT} { :root:not([data-theme="dark"]) & }`, ':root[data-theme="light"] &']);
    }),
  ],
} satisfies Config;
