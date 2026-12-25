"use client";

import Link from "next/link";
import { useRef } from "react";
import { Menu } from "lucide-react";
import { ThemeMenuItem } from "@/components/theme/ThemeToggle";

// Below md the header links live in a native popover: Escape and a tap outside close it.
export function MobileMenu({ links }: { links: readonly (readonly [string, string])[] }) {
  const menu = useRef<HTMLDivElement>(null);
  return (
    <div className="md:hidden">
      <button type="button" popoverTarget="site-menu" aria-label="Menu" className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-ink transition-colors hover:bg-surface-3">
        <Menu size={20} aria-hidden="true" />
      </button>
      <div ref={menu} id="site-menu" popover="auto" className="site-menu bubble tail-tr fixed inset-auto right-5 top-[4.5rem] m-0 w-[min(18rem,calc(100vw-2.5rem))] border-0 bg-brand-600 p-3 text-snow shadow-pop">
        <ul>
          {links.map(([label, href]) => (
            <li key={label}>
              <Link href={href} onClick={() => menu.current?.hidePopover()} className="block rounded-2xl px-4 py-3 font-display text-xl font-bold transition-colors hover:bg-brand-700 focus-visible:outline-snow">{label}</Link>
            </li>
          ))}
          <li className="mt-2 border-t border-snow/25 pt-2">
            <ThemeMenuItem className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left font-semibold transition-colors hover:bg-brand-700 focus-visible:outline-snow" />
          </li>
        </ul>
      </div>
    </div>
  );
}
