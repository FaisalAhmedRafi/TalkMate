import Image from "next/image";
import { Lock } from "lucide-react";
import { TONE } from "@/components/marketing/tones";
import { MODE_ICON } from "@/components/ui/Glyph";
import type { Mode } from "@/lib/modes";
import { Go } from "./Go";
import { MODE_LOOK } from "./looks";

/** One practice mode on Home: a vivid tile with its picture, or a wide photo with a coloured label. */
export function ModeTile({ m, locked, onLocked, className = "" }: { m: Mode; locked: boolean; onLocked: (title: string) => void; className?: string }) {
  const { tone, photo, focus } = MODE_LOOK[m.id];
  const Icon = MODE_ICON[m.id];
  const label = (
    <>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Icon size={18} aria-hidden="true" className={`shrink-0 ${photo ? "" : "hidden sm:block"}`} />
        <span className="font-display text-base font-extrabold leading-tight sm:text-lg">{m.title}</span>
        {!m.premium && <span className="rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold text-canvas">Free</span>}
      </span>
      <span className={`mt-1.5 text-pretty text-sm font-medium leading-snug ${photo ? "block" : "hidden sm:block"}`}>{m.desc}</span>
    </>
  );
  const badge = locked && (
    <span className="absolute right-3 top-3 flex h-8 items-center gap-1.5 rounded-full bg-canvas px-2.5 text-xs font-semibold text-ink">
      <Lock size={13} aria-hidden="true" /> <span className={photo ? "" : "sr-only"}>Premium</span>
    </span>
  );
  const open = { href: `/${m.id}`, locked, onLocked: () => onLocked(m.title) };

  return (
    <li className={className}>
      {photo ? (
        <Go {...open} className="lift bubble tail-bl relative block h-full min-h-60 w-full overflow-hidden bg-surface-2 text-left">
          <Image src={photo} alt="" fill sizes="(min-width: 1024px) 32rem, 100vw" style={{ objectPosition: focus }} className="zoom object-cover" />
          {badge}
          <span className={`bubble tail-bl absolute bottom-3 left-3 block max-w-[min(20rem,calc(100%-1.5rem))] px-5 py-4 ${TONE[tone]}`}>{label}</span>
        </Go>
      ) : (
        <Go {...open} className={`lift bubble tail-br flex h-full w-full flex-col gap-3 p-2.5 text-left sm:p-3 ${TONE[tone]}`}>
          <span className="bubble tail-tr relative block min-h-24 w-full flex-1 sm:min-h-44 lg:min-h-0 overflow-hidden bg-canvas/10">
            <Image src={m.image} alt="" fill sizes="(min-width: 1024px) 17rem, 50vw" className="zoom object-cover" />
            {badge}
          </span>
          <span className="block px-1.5 pb-1.5 sm:px-2">{label}</span>
        </Go>
      )}
    </li>
  );
}
