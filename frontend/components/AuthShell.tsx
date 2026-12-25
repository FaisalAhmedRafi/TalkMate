import Link from "next/link";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

// The card used by the forgot / reset password pages (the login page has its own layout with the illustration)
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-4 text-ink">
      <ThemeToggle className="fixed right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-surface text-ink transition-colors hover:bg-surface-2" />
      <div className="w-full max-w-sm rounded-2xl border border-line/10 bg-surface p-8 shadow-2xl">
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo/logo-mark.png" alt="" width={40} height={40} className="h-10 w-10 object-contain" />
          <p className="text-base font-bold tracking-tight text-ink/90">TalkMate</p>
        </div>
        <h1 className="mt-6 text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
        <Link href="/login" className="mt-5 block text-center text-sm text-brand-400 hover:text-brand-300">Back to sign in</Link>
      </div>
    </main>
  );
}

export const authInput = "w-full rounded-lg border border-line/15 bg-canvas px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40";
export const authLabel = "mb-1.5 block text-xs font-medium text-muted";
export const authButton = "w-full rounded-lg bg-brand-600 py-3 text-sm font-semibold text-snow hover:bg-brand-500 disabled:opacity-50";
