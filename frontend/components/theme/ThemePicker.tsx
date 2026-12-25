"use client";
import { Check } from "lucide-react";
import { setTheme, useDeviceTheme, useThemeChoice, type ThemeChoice } from "@/lib/theme";

const OPTIONS: { value: ThemeChoice; title: string }[] = [
  { value: "system", title: "Same as device" }, { value: "light", title: "Light" }, { value: "dark", title: "Dark" },
];

/** A tiny TalkMate page in one theme. */
const Preview = ({ theme, className = "" }: { theme: "light" | "dark"; className?: string }) => (
  <span className={`${theme === "light" ? "theme-light" : "theme-dark"} absolute inset-0 flex flex-col gap-1.5 bg-canvas p-3 ${className}`}>
    <span className="h-7 w-[85%] rounded-lg rounded-bl-[0.2rem] bg-brand-600" />
    <span className="flex flex-1 gap-1.5">
      <span className="flex-1 rounded-lg rounded-tl-[0.2rem] bg-sun" /><span className="flex-1 rounded-lg rounded-br-[0.2rem] bg-coral" /><span className="flex-1 rounded-lg rounded-tr-[0.2rem] bg-mint" />
    </span>
    <span className="h-1.5 w-3/4 rounded-full bg-ink" />
    <span className="h-1.5 w-1/2 rounded-full bg-muted" />
  </span>
);

/** Account > Settings: device, light or dark, each with a small picture of it. */
export function ThemePicker() {
  const choice = useThemeChoice(), device = useDeviceTheme();
  return (
    <fieldset>
      <legend className="text-sm font-semibold">Appearance</legend>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
        {OPTIONS.map(({ value, title }) => (
          <label key={value} className={`lift relative cursor-pointer rounded-2xl border-2 bg-surface p-1.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-400 sm:p-2 ${choice === value ? "border-mint-deep" : "border-line/10 hover:border-line/30"}`}>
            <input type="radio" name="theme" value={value} checked={choice === value} onChange={(e) => setTheme(value, e.currentTarget.parentElement!)} className="sr-only" />
            <span aria-hidden="true" className="relative block aspect-[4/3] overflow-hidden rounded-xl border border-line/10">
              <Preview theme={value === "light" ? "light" : "dark"} />
              {value === "system" && <Preview theme="light" className="[clip-path:polygon(0_0,62%_0,38%_100%,0_100%)]" />}
            </span>
            <span className="flex min-h-11 items-center justify-between gap-1 px-1.5 pt-1.5 text-sm font-semibold leading-tight">
              <span>{title}{value === "system" && <span className="block min-h-4 text-xs font-medium text-muted">{device && `Now ${device}`}</span>}</span>
              {choice === value && <Check size={18} strokeWidth={3} aria-hidden="true" className="shrink-0 text-mint-deep max-sm:hidden" />}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
