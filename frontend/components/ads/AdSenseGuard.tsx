"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { AD_PATHS, ADSENSE_SRC } from "@/lib/ads";

// AdSense cannot be unloaded: after a client-side navigation its Auto ads would follow the
// learner to the next page. So a page without ads is reloaded once, which starts it clean.
export function AdSenseGuard() {
  const path = usePathname();
  useEffect(() => {
    if (!AD_PATHS.includes(path) && document.querySelector(`script[src="${ADSENSE_SRC}"]`)) window.location.reload();
  }, [path]);
  return null;
}
