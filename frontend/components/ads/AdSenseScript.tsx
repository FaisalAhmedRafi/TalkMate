import { ADSENSE_SRC } from "@/lib/ads";

// Loads AdSense on the page that renders it. Only the landing page (app/page.tsx) and the
// dashboard may do so. React 19 moves an async script into <head> and adds it only once.
// A plain tag: next/script adds a data-nscript attribute AdSense warns about.
export function AdSenseScript() {
  return <script async src={ADSENSE_SRC} crossOrigin="anonymous" />;
}
