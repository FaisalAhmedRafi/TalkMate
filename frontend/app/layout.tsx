import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeSync } from "@/components/theme/ThemeSync";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import { THEME_SCRIPT, pageColor } from "@/theme";

// Google AdSense publisher ID. The account is verified on edsol.academy (AdSense
// only accepts the root domain); ads are shown on this site only. Auto ads are
// placed by Google; consent for the EEA, UK and Switzerland comes from Google's
// own consent message (AdSense > Privacy & messaging), which this script loads.
// Self-hosted by next/font (no request to Google at runtime, so the CSP is unchanged).
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display", display: "swap" });

const ADSENSE_CLIENT = "ca-pub-7059764586079379";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  category: "education",
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", title: SITE_TITLE, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  // Google Search Console "HTML tag" verification code (optional)
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  other: { "google-adsense-account": ADSENSE_CLIENT },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, colorScheme: "dark light",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: pageColor("light") }, { media: "(prefers-color-scheme: dark)", color: pageColor("dark") }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // the script below may add data-theme before React starts, which is not a mismatch to warn about
    <html lang="en" className={`${body.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        {/* A plain async tag: next/script adds a data-nscript attribute AdSense warns about. */}
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          crossOrigin="anonymous"
        />
      </head>
      <body className="bg-canvas font-sans text-ink antialiased">
        {/* A saved light or dark choice, applied before anything is painted. First in <body>, because AdSense adds its own scripts to <head> before React starts. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
