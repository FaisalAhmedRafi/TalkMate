"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, Copy, Crown, Gift, Link2, type LucideIcon } from "lucide-react";
import { TONE, type Tone } from "@/components/marketing/tones";
import { ErrorText } from "@/components/Modal";
import { api, type Referral } from "@/lib/api";
import { SubPage } from "./SubPage";

const STEPS: { icon: LucideIcon; tone: Tone; title: string; sub: string }[] = [
  { icon: Link2, tone: "sun", title: "Invite your friends", sub: "Share the invite link with your friends." },
  { icon: Crown, tone: "coral", title: "Friend joins TalkMate", sub: "They sign up with your link and start a subscription." },
  { icon: Gift, tone: "mint", title: "You both get 1 month free Premium", sub: "Your subscription will be extended." },
];

export function ReferView({ onBack, onToast }: { onBack: () => void; onToast: (message: string) => void }) {
  const [info, setInfo] = useState<Referral | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.account.referral().then(setInfo).catch((e) => setError(e instanceof Error ? e.message : "Couldn't load your invite link"));
  }, []);

  const link = info ? `${window.location.origin}/login?ref=${info.code}` : "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast("Couldn't copy. Select the link and copy it by hand.");
    }
  };

  return (
    <SubPage title="Refer a friend" subtitle="Get 1 month Premium for free." onBack={onBack}>
      <div className={`bubble tail-tl grid items-stretch overflow-hidden p-3 sm:grid-cols-2 ${TONE.violet}`}>
        <div className="flex flex-col justify-center gap-3 p-4 sm:p-6">
          <p className="text-balance font-display text-3xl font-extrabold leading-[1.1] tracking-tight">Give 1 month. Get 1 month.</p>
          <p className="font-medium">Invite friends and extend your Premium together.</p>
        </div>
        <div className="bubble tail-br relative min-h-52 overflow-hidden bg-surface-2">
          <Image src="/site/people/duo.jpg" alt="" fill sizes="(min-width: 640px) 22rem, 100vw" className="object-cover" />
        </div>
      </div>

      <section className="bubble tail-bl mt-4 bg-surface p-6">
        <h2 className="font-display text-xl font-extrabold">Share your link</h2>
        <div className="mt-4 flex items-center gap-3 rounded-full border border-line/10 px-5 py-3">
          <input readOnly value={link || "Loading…"} aria-label="Your invite link" onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 truncate bg-transparent text-sm font-semibold outline-none" />
          <button onClick={copy} disabled={!info} aria-label="Copy invite link" className="lift -my-1.5 -mr-3 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sun text-night hover:bg-ink hover:text-canvas disabled:opacity-40">
            {copied ? <Check size={20} /> : <Copy size={20} />}
          </button>
        </div>
        <ErrorText text={error} />
        {info && <p className="mt-3 text-xs text-muted">{info.invited} {info.invited === 1 ? "friend has" : "friends have"} joined with your link · {info.rewarded} rewarded</p>}
      </section>

      <section aria-label="How it works" className="bubble tail-tr mt-4 bg-surface p-6">
        <ul>
          {STEPS.map(({ icon: Icon, tone, title, sub }, i) => (
            <li key={title} className="relative flex items-center gap-4 pb-6 last:pb-0">
              {i < STEPS.length - 1 && <span aria-hidden className="absolute left-6 top-12 h-6 border-l border-dashed border-line/20" />}
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl rounded-bl-[0.3rem] ${TONE[tone]}`}><Icon size={20} /></span>
              <span><span className="block font-semibold">{title}</span><span className="text-xs text-muted">{sub}</span></span>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-6 text-pretty text-sm leading-relaxed text-muted">
        Premium extension is added once your invited friend starts a subscription as a new TalkMate user. The offer doesn't apply to existing accounts.
      </p>
    </SubPage>
  );
}
