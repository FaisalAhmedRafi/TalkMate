import Image from "next/image";
import Link from "next/link";
import { TONE } from "@/components/marketing/tones";
import { MODE_ICON } from "@/components/ui/Glyph";
import type { Mode } from "@/lib/modes";
import { MODE_LOOK } from "./looks";

/** One practice mode on Home: a vivid tile with its picture, or a wide photo with a coloured label. */
export function ModeTile({ m, className = "" }: { m: Mode; className?: string }) {
  const { tone, photo, focus } = MODE_LOOK[m.id];
  const Icon = MODE_ICON[m.id];
  const label = (
    <>
      <span className="flex items-center gap-2">
        <Icon size={18} aria-hidden="true" className={`shrink-0 ${photo ? "" : "hidden sm:block"}`} />
        <span className="font-display text-base font-extrabold leading-tight sm:text-lg">{m.title}</span>
      </span>
      <span className={`mt-1.5 text-pretty text-sm font-medium leading-snug ${photo ? "block" : "hidden sm:block"}`}>{m.desc}</span>
    </>
  );

  return (
    <li className={className}>
      {photo ? (
        <Link href={`/${m.id}`} className="lift bubble tail-bl relative block h-full min-h-60 w-full overflow-hidden bg-surface-2 text-left">
          <Image src={photo} alt="" fill sizes="(min-width: 1024px) 32rem, 100vw" style={{ objectPosition: focus }} className="zoom object-cover" />
          <span className={`bubble tail-bl absolute bottom-3 left-3 block max-w-[min(20rem,calc(100%-1.5rem))] px-5 py-4 ${TONE[tone]}`}>{label}</span>
        </Link>
      ) : (
        <Link href={`/${m.id}`} className={`lift bubble tail-br flex h-full w-full flex-col gap-3 p-2.5 text-left sm:p-3 ${TONE[tone]}`}>
          <span className="bubble tail-tr relative block min-h-24 w-full flex-1 sm:min-h-44 lg:min-h-0 overflow-hidden bg-night/10">
            <Image src={m.image} alt="" fill sizes="(min-width: 1024px) 17rem, 50vw" className="zoom object-cover" />
          </span>
          <span className="block px-1.5 pb-1.5 sm:px-2">{label}</span>
        </Link>
      )}
    </li>
  );
}
