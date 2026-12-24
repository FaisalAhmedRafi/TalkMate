"use client";
import { ArrowLeft } from "lucide-react";
import { TAB_TONE } from "@/components/dashboard/looks";
import { TONE } from "@/components/marketing/tones";

/** Back button + title + subtitle in the Account colour, the header every Account sub-page shares. */
export function SubPage({ title, subtitle, onBack, children }: {
  title: string; subtitle?: string; onBack: () => void; children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[760px]">
      <header className={`bubble tail-bl flex items-center gap-4 p-4 sm:gap-5 sm:p-6 ${TONE[TAB_TONE.account]}`}>
        <button onClick={onBack} aria-label="Back" className="lift grid h-12 w-12 shrink-0 place-items-center rounded-full bg-canvas text-ink hover:bg-ink hover:text-canvas"><ArrowLeft size={20} aria-hidden="true" /></button>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm font-medium">{subtitle}</p>}
        </div>
      </header>
      <div className="pt-6">{children}</div>
    </div>
  );
}
