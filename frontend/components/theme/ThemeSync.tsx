"use client";
import { useEffect } from "react";
import { watchTheme } from "@/lib/theme";

/** Mounted once in the root layout: follows the device and other tabs. Draws nothing. */
export function ThemeSync() {
  useEffect(() => watchTheme(), []);
  return null;
}
