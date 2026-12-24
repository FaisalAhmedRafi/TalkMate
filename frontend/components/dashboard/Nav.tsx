"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Flame, GraduationCap, LayoutGrid, Library, TrendingUp, User, Zap } from "lucide-react";
import { TONE } from "@/components/marketing/tones";
import type { Progress } from "@/lib/api";
import { LANGUAGE_PAGES } from "@/lib/languages";
import { plural } from "@/lib/progress";
import { TAB_TONE } from "./looks";

export const NAV = [
  { id: "home", label: "Home", icon: LayoutGrid },
  { id: "learn", label: "Learn", icon: BookOpen },
  { id: "courses", label: "Courses", icon: GraduationCap },
  { id: "explore", label: "Explore", icon: Library },
  { id: "progress", label: "Progress", icon: TrendingUp },
];

// On the dashboard itself "onNav" switches the tab; on the mode pages the same navigation is made of links.
type Props = { active: string; onNav?: (id: string) => void };
const hrefOf = (id: string) => (id === "home" ? "/dashboard" : `/dashboard?tab=${id}`);

function NavItem({ id, onNav, children, ...rest }: { id: string; onNav?: () => void; children: ReactNode; className: string; title?: string; "aria-label"?: string; "aria-current"?: "page" }) {
  return onNav ? <button onClick={onNav} {...rest}>{children}</button> : <Link href={hrefOf(id)} {...rest}>{children}</Link>;
}
// text on the active tab's coloured pill
const onPill = (id: string) => (TAB_TONE[id] === "violet" ? "text-ink" : "text-canvas");

export function Logo({ onHome, className = "", wordmark = "" }: { onHome?: () => void; className?: string; wordmark?: string }) {
  return (
    <NavItem id="home" onNav={onHome} aria-label="TalkMate home" className={`flex items-center gap-2 transition-opacity hover:opacity-80 ${className}`}>
      <Image src="/logo/logo-mark.png" alt="" width={36} height={36} className="h-9 w-9 object-contain" />
      <span className={`font-display text-lg font-bold tracking-tight ${wordmark}`}>TalkMate</span>
    </NavItem>
  );
}

/** Tablet and desktop: one coloured pill slides behind the active section. "language" opens the language settings. */
export function Sidebar({ active, onNav, onHome, language, level, onLanguage }: Props & {
  onHome?: () => void; language: string; level: string; onLanguage?: () => void;
}) {
  const photo = `/site/lang/${LANGUAGE_PAGES.find((l) => l.name === language)?.slug ?? "english"}.jpg`;
  const at = NAV.findIndex((n) => n.id === active);
  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-[84px] flex-col bg-canvas px-3 py-6 md:flex lg:w-[236px] lg:px-5">
      <Logo onHome={onHome} className="justify-center lg:justify-start lg:px-2" wordmark="hidden lg:inline" />
      <nav aria-label="Main" className="relative mt-9 flex flex-col gap-1">
        <span aria-hidden="true" style={{ transform: `translateY(${Math.max(0, at) * 52}px)${at < 0 ? " scale(0)" : ""}` }}
          className={`nav-pill bubble tail-bl absolute inset-x-0 top-0 h-12 ${TONE[TAB_TONE[at < 0 ? "home" : active]]}`} />
        {NAV.map(({ id, label, icon: Icon }) => (
          <NavItem key={id} id={id} onNav={onNav && (() => onNav(id))} title={label} aria-label={label} aria-current={active === id ? "page" : undefined}
            className={`relative flex h-12 items-center justify-center gap-3 rounded-2xl text-[0.9375rem] font-semibold transition-colors duration-200 lg:justify-start lg:px-4 ${active === id ? onPill(id) : "text-muted hover:bg-surface-2 hover:text-ink"}`}>
            <Icon size={20} aria-hidden="true" />
            <span className="hidden lg:inline">{label}</span>
          </NavItem>
        ))}
      </nav>
      <NavItem id="account&section=settings" onNav={onLanguage} title={`${language}, ${level}`} aria-label={`You are learning ${language}, ${level} level. Change it`}
        className="lift mt-auto flex items-center justify-center gap-3 rounded-2xl bg-surface p-2 text-left hover:bg-surface-2 lg:justify-start">
        <Image src={photo} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl object-cover" />
        <span className="hidden min-w-0 lg:block">
          <span className="block truncate text-sm font-semibold">{language}</span>
          <span className="block text-xs text-muted">{level}</span>
        </span>
      </NavItem>
    </aside>
  );
}

/** Phone: the same sections in a bottom bar. */
export function TabBar({ active, onNav }: Props) {
  const at = NAV.findIndex((n) => n.id === active);
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line/[0.08] bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="relative grid grid-cols-5">
        <span aria-hidden="true" style={{ transform: `translateX(${Math.max(0, at) * 100}%)${at < 0 ? " scale(0)" : ""}` }} className="nav-pill absolute left-0 top-2 flex w-1/5 justify-center">
          <span className={`h-8 w-14 rounded-2xl rounded-bl-[0.3rem] transition-colors duration-300 ${TONE[TAB_TONE[at < 0 ? "home" : active]]}`} />
        </span>
        {NAV.map(({ id, label, icon: Icon }) => (
          <NavItem key={id} id={id} onNav={onNav && (() => onNav(id))} aria-current={active === id ? "page" : undefined}
            className={`relative flex flex-col items-center gap-1 px-1 pb-2 pt-2 text-[11px] font-semibold transition-colors ${active === id ? "text-ink" : "text-muted active:text-ink"}`}>
            <span className={`flex h-8 items-center transition-colors ${active === id ? onPill(id) : ""}`}><Icon size={20} aria-hidden="true" /></span>
            {label}
          </NavItem>
        ))}
      </div>
    </nav>
  );
}

/** Top of the page: logo on phones, streak and XP, and the account button in the right corner. */
export function TopBar({ s, name, active, onNav, onHome }: { active: string; onNav: (id: string) => void; s: Progress; name: string; onHome: () => void }) {
  return (
    <div className="mb-5 flex items-center gap-2 sm:gap-3 lg:mb-6">
      <Logo onHome={onHome} className="mr-auto md:hidden" wordmark="hidden min-[400px]:inline" />
      <button onClick={() => onNav("progress")} aria-label={`Streak: ${plural(s.streak, "day")}. ${s.xp} XP. Open Progress`}
        className="flex h-11 items-center gap-3 rounded-full bg-surface px-4 text-sm font-bold transition-colors hover:bg-surface-2 sm:gap-4 md:ml-auto">
        <span className="flex items-center gap-1.5"><Flame size={17} aria-hidden="true" className="fill-coral text-coral" />{s.streak}</span>
        <span className="flex items-center gap-1.5"><Zap size={16} aria-hidden="true" className="fill-sun text-sun" />{s.xp}<span className="hidden font-medium text-muted sm:inline">XP</span></span>
      </button>
      <button onClick={() => onNav("account")} aria-label="Account" aria-current={active === "account" ? "page" : undefined}
        className={`flex h-11 max-w-[220px] items-center gap-2.5 rounded-full p-1.5 text-sm font-semibold transition-colors sm:pr-4 ${active === "account" ? TONE.blush : "bg-surface hover:bg-surface-2"}`}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-600 text-ink">
          {s.avatar
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={s.avatar} alt="" className="h-full w-full object-cover" />
            : <User size={16} aria-hidden="true" />}
        </span>
        <span className="hidden truncate sm:inline">{name}</span>
      </button>
    </div>
  );
}
