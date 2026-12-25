import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { THEME_KEY as KEY, pageColor, type Theme } from "@/theme";

// Light and dark. Without a choice the site follows the device (CSS alone, see tailwind.config.ts).
// A choice is kept in this browser and set as data-theme on <html>.
export type ThemeChoice = Theme | "system";
const DEVICE = "(prefers-color-scheme: light)";

const deviceTheme = (): Theme => (window.matchMedia(DEVICE).matches ? "light" : "dark");
const readChoice = (): ThemeChoice => (document.documentElement.dataset.theme as Theme | undefined) ?? "system";
const shownTheme = (): Theme => { const c = readChoice(); return c === "system" ? deviceTheme() : c; };

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

function apply(choice: ThemeChoice) {
  const root = document.documentElement, shifting = "themeShift" in root.dataset;
  root.dataset.themeShift = ""; // no colour may trail behind through its own hover transition
  if (choice === "system") delete root.dataset.theme;
  else root.dataset.theme = choice;
  tell();
  void document.body.offsetHeight; // the new colours are in place before transitions come back
  if (!shifting) delete root.dataset.themeShift;
}

/** Keeps the page in step with the device and with other tabs, and the browser's own bar in the page colour. Mounted once (ThemeSync). */
export function watchTheme() {
  const bar = () => document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { const c = pageColor(shownTheme()); if (m.content !== c) m.content = c; });
  const head = new MutationObserver(bar); // Next puts its own values back when another page opens
  const otherTab = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) apply(e.newValue === "light" || e.newValue === "dark" ? e.newValue : "system");
  };
  const device = window.matchMedia(DEVICE);
  bar();
  head.observe(document.head, { childList: true, subtree: true, attributeFilter: ["content"] });
  listeners.add(bar);
  window.addEventListener("storage", otherTab);
  device.addEventListener("change", tell);
  return () => { head.disconnect(); listeners.delete(bar); window.removeEventListener("storage", otherTab); device.removeEventListener("change", tell); };
}

let running: ViewTransition | undefined;
/** Saves the choice and shows it. The new theme opens as a circle from the control that was used. */
export function setTheme(choice: ThemeChoice, from?: Element) {
  const before = shownTheme();
  const change = () => {
    try { if (choice === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, choice); } catch { /* storage is blocked: the choice lasts until the page is closed */ }
    flushSync(() => apply(choice));
  };
  const after = choice === "system" ? deviceTheme() : choice;
  if (!from || before === after || !document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return change();

  const root = document.documentElement, box = from.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  root.style.setProperty("--theme-x", `${x}px`);
  root.style.setProperty("--theme-y", `${y}px`);
  root.style.setProperty("--theme-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  root.dataset.themeShift = "";
  const shift = (running = document.startViewTransition(change));
  shift.ready.catch(() => {}); // skipped (a hidden tab, or another transition took over): the change itself still happens
  shift.finished.finally(() => { if (running === shift) delete root.dataset.themeShift; }); // a second quick press has its own
}

/** The one-button switch: the opposite of what is on screen. Going back to what the device uses removes the choice, so the site follows the device again. */
export function toggleTheme(from?: Element) {
  const next: Theme = shownTheme() === "light" ? "dark" : "light";
  setTheme(next === deviceTheme() ? "system" : next, from);
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
/** What the learner chose, and what the device asks for. */
export const useThemeChoice = () => useSyncExternalStore(subscribe, readChoice, () => "system" as ThemeChoice);
export const useDeviceTheme = () => useSyncExternalStore(subscribe, deviceTheme, () => null);
