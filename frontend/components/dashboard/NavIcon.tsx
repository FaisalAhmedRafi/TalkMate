import type { ReactNode } from "react";

// The navigation's own icons: a solid shape in the text colour plus one part in the section's colour (--tint).
// The solid shape alone says what the icon is, so it stays readable where the colour is pale on the page.
// The "ni-" parts move on hover and once when their section opens (app/globals.css).
const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const tint = "rgb(var(--tint))";
const dark = "rgb(var(--night))"; // small details on a coloured part, readable in both themes

const DRAWING: Record<string, ReactNode> = {
  // a house in the shape of a speech bubble
  home: (
    <>
      <path fill={tint} d="M12 4.6 19.2 10.7v7.7a2.8 2.8 0 0 1-2.8 2.8H5.5a.7.7 0 0 1-.7-.7v-9.8Z" />
      <path className="ni-door" fill="var(--door, currentColor)" d="M9.6 21.2v-3.9a2.4 2.4 0 0 1 4.8 0v3.9Z" />
      <path className="ni-roof" {...line} strokeWidth={2.7} d="M2.7 11.3 12 3.4l9.3 7.9" />
    </>
  ),
  // an open book; the right page turns
  learn: (
    <>
      <path fill="currentColor" d="M11.3 6.9C9.4 5.3 6.7 4.5 3.7 4.4A1.5 1.5 0 0 0 2.1 5.9v11.2c0 .8.6 1.4 1.4 1.5 2.9.2 5.6.9 7.8 2.5Z" />
      <g className="ni-page">
        <path fill={tint} d="M12.7 6.9c1.9-1.6 4.6-2.4 7.6-2.5a1.5 1.5 0 0 1 1.6 1.5v11.2c0 .8-.6 1.4-1.4 1.5-2.9.2-5.6.9-7.8 2.5Z" />
        <path {...line} stroke={dark} strokeWidth={1.6} d="M15.4 10.1c1-.5 2.1-.8 3.3-1M15.4 13.9c1-.5 2.1-.8 3.3-1" />
      </g>
    </>
  ),
  // a graduation cap; the tassel swings
  courses: (
    <g className="ni-cap">
      <path fill={tint} d="M5.7 11.5v5.2c0 2 2.8 3.7 6.3 3.7s6.3-1.7 6.3-3.7v-5.2L12 14.7Z" />
      <path fill="currentColor" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" d="M12 4.3 21.7 8.9 12 13.5 2.3 8.9Z" />
      <g className="ni-tassel">
        <path {...line} strokeWidth={1.8} d="M21.5 9.2v5.3" />
        <circle fill="currentColor" cx={21.5} cy={16.1} r={1.7} />
      </g>
    </g>
  ),
  // a compass; the needle looks for the way
  explore: (
    <>
      <circle cx={12} cy={12} r={8.7} fill={tint} stroke="currentColor" strokeWidth={2.5} />
      <path className="ni-needle" fill={dark} stroke={dark} strokeWidth={0.8} strokeLinejoin="round" d="M16.5 7.5 13.8 13.8 7.5 16.5 10.2 10.2Z" />
    </>
  ),
  // bars that grow
  progress: (
    <>
      <rect className="ni-bar" x={2.8} y={13.4} width={5} height={7.8} rx={1.7} fill="currentColor" />
      <rect className="ni-bar" x={9.5} y={8.7} width={5} height={12.5} rx={1.7} fill={tint} />
      <rect className="ni-bar" x={16.2} y={2.8} width={5} height={18.4} rx={1.7} fill="currentColor" />
    </>
  ),
};

export function NavIcon({ id, size = 26, className = "" }: { id: string; size?: number; className?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={`ni shrink-0 overflow-visible ${className}`}>{DRAWING[id]}</svg>;
}
