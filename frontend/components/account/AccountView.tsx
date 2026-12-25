"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, Crown, Gift, LayoutList, LifeBuoy, LogOut, Settings, SlidersHorizontal, User, type LucideIcon } from "lucide-react";
import { TabHeader } from "@/components/dashboard/TabHeader";
import { TAB_TONE } from "@/components/dashboard/looks";
import { TONE, type Tone } from "@/components/marketing/tones";
import type { Progress } from "@/lib/api";
import { admin } from "@/lib/admin";
import { PersonalizationView } from "./PersonalizationView";
import { ProfileView } from "./ProfileView";
import { ReferView } from "./ReferView";
import { SettingsView } from "./SettingsView";
import { SupportView } from "./SupportView";
import { SubscriptionView } from "./SubscriptionView";

export type AccountSection = "menu" | "personalization" | "subscriptions" | "refer" | "profile" | "settings" | "support";

const FOOTER = [
  "Privacy Policy", "Terms and Conditions", "End User License Agreement",
  "Safety and Crisis Resources", "Cookie Preferences", "Do not sell/share my personal information",
];

/** One section of the account, as a tile with a coloured icon. */
function Tile({ icon: Icon, tone, title, sub, onClick }: { icon: LucideIcon; tone: Tone; title: string; sub: string; onClick: () => void }) {
  return (
    <li>
      <button onClick={onClick} className="lift bubble tail-bl flex h-full w-full items-center gap-4 bg-surface p-4 text-left hover:bg-surface-2 sm:p-5">
        <span aria-hidden="true" className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl rounded-bl-[0.3rem] ${TONE[tone]}`}><Icon size={24} /></span>
        <span>
          <span className="block font-display text-lg font-extrabold leading-tight">{title}</span>
          <span className="mt-1 block text-sm leading-snug text-muted">{sub}</span>
        </span>
      </button>
    </li>
  );
}

export function AccountView({ start, s, onSettings, onLogout, onToast, onSnapshot }: {
  start: AccountSection; s: Progress; onSettings: (patch: { language?: string; nativeLanguage?: string; level?: string }) => void; onLogout: () => void;
  onToast: (message: string) => void; onSnapshot: (p: Progress) => void;
}) {
  const [view, setView] = useState<AccountSection>(start);
  const router = useRouter();
  // only admins (ADMIN_EMAILS on the backend) see the Admin panel row
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => { admin.me().then((r) => setIsAdmin(r.admin)).catch(() => {}); }, []);
  const back = () => setView("menu");

  if (view === "personalization") return <PersonalizationView onBack={back} onToast={onToast} />;
  if (view === "settings") return <SettingsView s={s} onBack={back} onSettings={onSettings} onToast={onToast} />;
  if (view === "profile") return <ProfileView onBack={back} onToast={onToast} onSnapshot={onSnapshot} onLogout={onLogout} />;
  if (view === "support") return <SupportView onBack={back} onToast={onToast} />;
  if (view === "refer") return <ReferView onBack={back} onToast={onToast} />;
  if (view === "subscriptions") return <SubscriptionView onBack={back} onToast={onToast} onSnapshot={onSnapshot} />;

  const name = s.name?.trim() || s.email.split("@")[0];
  return (
    <div className="mx-auto max-w-[1000px]">
      <TabHeader tone={TAB_TONE.account} title={name} lead={s.email}
        compact aside={(
          <span className="grid h-20 w-20 place-items-center overflow-hidden rounded-3xl rounded-br-[0.3rem] bg-canvas text-ink sm:h-28 sm:w-28">
            {s.avatar
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={s.avatar} alt="Your profile picture" className="h-full w-full object-cover" />
              : <User size={44} aria-hidden="true" />}
          </span>
        )}>
        <span className="flex items-center gap-2 rounded-full bg-canvas px-4 py-2 text-sm font-bold text-ink">
          {s.premium && <Crown size={16} aria-hidden="true" className="fill-sun text-sun-deep" />}{s.premium ? "Premium" : "Free plan"}
        </span>
        <span className="rounded-full bg-canvas px-4 py-2 text-sm font-bold text-ink">{s.language}, {s.level}</span>
      </TabHeader>

      <h2 className="sr-only">Account settings</h2>
      <ul className="mt-3 grid gap-3 sm:mt-4 sm:grid-cols-2 sm:gap-4">
        <Tile icon={User} tone="violet" title="Profile" sub="Name, picture, contact details and password." onClick={() => setView("profile")} />
        <Tile icon={Settings} tone="azure" title="Settings" sub="Languages, level, light or dark." onClick={() => setView("settings")} />
        <Tile icon={SlidersHorizontal} tone="mint" title="Personalization" sub="Tell us why and how you learn." onClick={() => setView("personalization")} />
        <Tile icon={CalendarCheck} tone="sun" title="Subscriptions" sub="Your plan, and ways to change it." onClick={() => setView("subscriptions")} />
        <Tile icon={Gift} tone="coral" title="Refer a friend" sub="Get 1 month Premium for free." onClick={() => setView("refer")} />
        <Tile icon={LifeBuoy} tone="blush" title="Support" sub="Contact our support team." onClick={() => setView("support")} />
        {isAdmin && <Tile icon={LayoutList} tone="azure" title="Admin panel" sub="Analytics and learning content." onClick={() => router.push("/admin")} />}
      </ul>

      <button onClick={onLogout} className="lift mt-6 inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-danger/50 px-6 font-bold text-danger hover:border-danger hover:bg-danger hover:text-canvas">
        <LogOut size={18} aria-hidden="true" /> Log out
      </button>

      <ul className="mt-10 flex flex-wrap gap-x-5 gap-y-1 pb-6 text-xs text-muted">
        {FOOTER.map((t) => <li key={t}>{t}</li>)}
      </ul>
    </div>
  );
}
