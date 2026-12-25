"use client";
import { Moon, Sun } from "lucide-react";
import { toggleTheme } from "@/lib/theme";

// Both states are in the page and CSS shows the right one, so the button is correct before any script has run.
const ROUND = "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-ink transition-colors hover:bg-surface-2";

/** Round button that switches between light and dark. */
export function ThemeToggle({ className = ROUND }: { className?: string }) {
  return (
    <button type="button" onClick={(e) => toggleTheme(e.currentTarget)} className={className}>
      <span className="light:hidden"><Sun size={20} aria-hidden="true" /><span className="sr-only">Switch to light mode</span></span>
      <span className="hidden light:block"><Moon size={20} aria-hidden="true" /><span className="sr-only">Switch to dark mode</span></span>
    </button>
  );
}

/** The same switch as a line in a menu. */
export function ThemeMenuItem({ className = "flex min-h-12 w-full items-center gap-3.5 rounded-2xl px-3 py-2 text-left font-semibold transition-colors hover:bg-surface-3" }: { className?: string }) {
  return (
    <button type="button" onClick={(e) => toggleTheme(e.currentTarget)} className={className}>
      <Sun size={21} aria-hidden="true" className="shrink-0 light:hidden" /><span className="light:hidden">Light mode</span>
      <Moon size={21} aria-hidden="true" className="hidden shrink-0 light:block" /><span className="hidden light:inline">Dark mode</span>
    </button>
  );
}
