import type { ReactNode } from "react";
import { TONE, type Tone } from "@/components/marketing/tones";

/** The coloured block on top of a dashboard tab. "aside" holds something useful: a ring, a picture, the next step.
    With "compact" it is small enough to sit beside the title on a phone; otherwise it goes under the text there. */
export function TabHeader({ tone, title, lead, children, aside, compact }: {
  tone: Tone; title: ReactNode; lead?: ReactNode; children?: ReactNode; aside?: ReactNode; compact?: boolean;
}) {
  return (
    <header className={`bubble tail-bl grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 p-6 sm:flex sm:justify-between sm:gap-6 sm:p-8 lg:px-10 ${TONE[tone]}`}>
      <div className="contents min-w-0 sm:block">
        <h1 className={`text-balance font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl ${compact ? "" : "col-span-2"}`}>{title}</h1>
        {lead && <p className="col-span-2 mt-3 max-w-[52ch] text-pretty font-medium leading-relaxed">{lead}</p>}
        {children && <div className="col-span-2 mt-5 flex flex-wrap items-center gap-2 sm:gap-3">{children}</div>}
      </div>
      {aside && <div className={`shrink-0 ${compact ? "col-start-2 row-start-1" : "col-span-2 mt-6 sm:mt-0"}`}>{aside}</div>}
    </header>
  );
}
