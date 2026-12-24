import type { CSSProperties, ReactNode } from "react";

/** A progress ring. Its colour is the text colour; the centre repeats the value for sighted people only. "small" is its size on a phone. */
export function Ring({ value, label, text, size, small = size, thick = 12, className = "", children }: {
  value: number; label: string; text: string; size: number; small?: number; thick?: number; className?: string; children?: ReactNode;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <span className="relative grid h-[--small] w-[--small] shrink-0 place-items-center sm:h-[--size] sm:w-[--size]" style={{ "--size": `${size}px`, "--small": `${small}px` } as CSSProperties}>
      <progress value={pct} max={100} aria-label={label} aria-valuetext={text} className={`dial ${className}`}
        style={{ "--pct": pct, "--thick": `${thick}px` } as CSSProperties} />
      <span aria-hidden="true" className="absolute text-center">{children}</span>
    </span>
  );
}
