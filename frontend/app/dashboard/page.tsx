"use client";

import { ViewTransition, addTransitionType, startTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Crown } from "lucide-react";
import { Modal, ErrorText } from "@/components/Modal";
import { ProgressView } from "@/components/ProgressView";
import { CoursesView } from "@/components/CoursesView";
import { LearnView } from "@/components/LearnView";
import { ExploreView } from "@/components/ExploreView";
import { AccountView, type AccountSection } from "@/components/account/AccountView";
import { HomeView } from "@/components/dashboard/HomeView";
import { NAV, Sidebar, TabBar, TopBar } from "@/components/dashboard/Nav";
import { useCoursePath } from "@/components/dashboard/useCoursePath";
import { courseById, loadCourseId, saveCourseId, type Course } from "@/lib/courses";
import { api, clearToken, getToken, type Progress, type Stats } from "@/lib/api";

const TABS = [...NAV.map((n) => n.id), "account"]; // in navigation order: the page slides the same way
const EMPTY: Progress = {
  email: "", name: null, avatar: null, xp: 0, streak: 0, longest: 0, messages: 0, premium: false,
  language: "Spanish", nativeLanguage: "English", level: "Beginner", today: [], needsDetails: false,
};

export default function Dashboard() {
  const router = useRouter();
  const main = useRef<HTMLElement>(null);
  const [active, setActive] = useState("home");
  const [s, setS] = useState<Progress>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [upsell, setUpsell] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [account, setAccount] = useState<{ start: AccountSection; n: number }>({ start: "menu", n: 0 }); // n restarts the tab, so its menu opens again
  const [courseId, setCourseId] = useState(() => courseById(loadCourseId()).id); // the course shown on Learn
  const course = courseById(courseId);
  const path = useCoursePath(course, loaded);

  useEffect(() => {
    if (!getToken()) { router.replace("/login"); return; }
    api.progress.get()
      .then((p) => {
        if (p.needsDetails) { router.replace("/complete-profile"); return; } // a Google account that has not added country and phone yet
        setS(p); setLoaded(true);
        // other pages link here with ?tab=learn / ?tab=progress, and a reload keeps the open tab
        const query = new URLSearchParams(window.location.search);
        const tab = query.get("tab");
        if (tab && TABS.includes(tab)) setActive(tab);
        if (tab === "account" && query.get("section") === "settings") setAccount((a) => ({ start: "settings", n: a.n + 1 })); // the language button on the mode pages
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : "Couldn't load your progress"));
  }, [router]);

  // practice time per day and achievements, used by Home and Progress
  useEffect(() => {
    if (!loaded) return;
    api.progress.stats().then((r) => { setStats(r); setStatsError(null); })
      .catch((e) => setStatsError(e instanceof Error ? e.message : "Couldn't load stats"));
  }, [loaded, s.messages, s.streak]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const goTo = (id: string, section: AccountSection = "menu") => {
    if (id === "account" && (active !== "account" || section !== account.start || section === "menu")) setAccount((a) => ({ start: section, n: a.n + 1 }));
    if (id === active) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    startTransition(() => {
      addTransitionType(TABS.indexOf(id) > TABS.indexOf(active) ? "tab-next" : "tab-prev");
      setActive(id);
    });
  };
  // Runs before the new tab is drawn, so the page is already at the top when it slides in.
  const shown = useRef(active);
  useLayoutEffect(() => {
    if (shown.current === active) return;
    shown.current = active;
    window.scrollTo({ top: 0 });
    window.history.replaceState(null, "", active === "home" ? "/dashboard" : `/dashboard?tab=${active}`);
    if (document.activeElement === document.body) main.current?.focus({ preventScroll: true }); // the clicked button went away with the old tab
  }, [active]);

  const fail = (e: unknown) => setToast(e instanceof Error ? e.message : "Something went wrong");
  const updateSettings = (patch: { language?: string; nativeLanguage?: string; level?: string }) => {
    setS((p) => ({ ...p, ...patch }));
    api.progress.settings(patch).catch(fail);
  };
  const unlockPremium = () =>
    api.progress.premium()
      .then((p) => { setS(p); setUpsell(null); setToast("Premium unlocked (demo)"); })
      .catch(fail);
  const logout = () => { clearToken(); router.replace("/login"); };
  // a course picked on the Courses page becomes the selected course and opens its learning path
  const openCourse = (c: Course) => { setCourseId(c.id); saveCourseId(c.id); goTo("learn"); };

  if (!loaded) return <Loading error={loadError} />;

  const displayName = s.name?.trim() || s.email.split("@")[0] || "Account";
  const learner = { targetLanguage: s.language, nativeLanguage: s.nativeLanguage, level: s.level };

  // the outer ViewTransition fades the whole dashboard out when a mode opens, the inner one slides the tabs
  return (
    <ViewTransition default="none" exit="tab-out">
    <div className="min-h-screen bg-canvas text-ink">
      <Sidebar active={active} onNav={goTo} onHome={() => goTo("home")} language={s.language} level={s.level}
        onLanguage={() => goTo("account", "settings")} />
      <TabBar active={active} onNav={goTo} />

      <main ref={main} tabIndex={-1} className="px-4 pb-28 pt-4 outline-none md:pb-12 md:pl-[104px] md:pr-6 lg:pl-[256px] lg:pr-8 lg:pt-6">
        <TopBar s={s} name={displayName} active={active} onNav={goTo} onHome={() => goTo("home")} />
        <ViewTransition key={active} default="none"
          enter={{ "tab-next": "tab-next", "tab-prev": "tab-prev", default: "none" }} exit="tab-out">
          <div>
            {active === "learn" ? <LearnView course={course} path={path} premium={s.premium} onSelectCourse={openCourse} onLocked={setUpsell} />
              : active === "courses" ? <CoursesView selected={courseId} onSelect={openCourse} />
              : active === "explore" ? <ExploreView premium={s.premium} onLocked={setUpsell} />
              : active === "progress" ? <ProgressView s={s} stats={stats} error={statsError} onOpenFeedback={() => setFeedbackOpen(true)} />
              : active === "account" ? <AccountView key={account.n} start={account.start} s={s} onSettings={updateSettings} onLogout={logout} onToast={setToast} onSnapshot={setS} />
              : <HomeView s={s} name={displayName.split(/\s+/)[0]} stats={stats} statsError={statsError} course={course} path={path} onNav={goTo} onInvite={() => goTo("account", "refer")} onFeedback={() => setFeedbackOpen(true)} onLocked={setUpsell} />}
          </div>
        </ViewTransition>
      </main>

      {feedbackOpen && <FeedbackModal learner={learner} texts={s.today} onClose={() => setFeedbackOpen(false)} />}

      {upsell && (
        <Modal onClose={() => setUpsell(null)} label="Upgrade to Premium">
          <div aria-hidden="true" className="-mx-2 -mt-2 mb-6 grid grid-cols-3 gap-2 pr-10">
            {["call", "roleplay", "characters"].map((m) => (
              <Image key={m} src={`/modes/${m}.png`} alt="" width={350} height={200} className="bubble tail-bl aspect-square object-cover" />
            ))}
          </div>
          <h2 className="flex items-center gap-2.5 text-2xl font-extrabold leading-tight"><Crown size={24} aria-hidden="true" className="shrink-0 fill-sun text-sun-deep" />{upsell === "Premium" ? "Get TalkMate Premium" : `${upsell} is a Premium mode`}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">Unlock all 10 learning modes. Billing isn't connected in this clone, so this button unlocks everything for testing.</p>
          <button onClick={unlockPremium} className="lift mt-6 min-h-12 w-full rounded-full bg-sun font-bold text-night hover:bg-ink hover:text-canvas">Unlock all modes (demo)</button>
        </Modal>
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-6">
          <p role="status" className="pop rounded-3xl rounded-bl-[0.3rem] bg-sun px-5 py-3 text-center text-sm font-bold text-night shadow-2xl">{toast}</p>
        </div>
      )}
    </div>
    </ViewTransition>
  );
}

/** The first moment: the shape of the page while the learner's progress loads, or a way to try again. */
function Loading({ error }: { error: string | null }) {
  if (error) {
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-5 bg-canvas px-6 text-center text-ink">
        <p className="max-w-[40ch] text-lg">{error}</p>
        <button onClick={() => location.reload()} className="lift min-h-12 rounded-full bg-sun px-6 font-bold text-night hover:bg-ink hover:text-canvas">Try again</button>
      </div>
    );
  }
  return (
    <div role="status" className="min-h-screen bg-canvas px-4 pt-20 md:pl-[104px] md:pr-6 lg:pl-[256px] lg:pr-8">
      <span className="sr-only">Loading your dashboard</span>
      <div aria-hidden="true" className="mx-auto grid max-w-[1240px] gap-3 sm:gap-4 lg:grid-cols-3">
        <div className="bubble tail-bl h-72 bg-brand-600/40 lg:col-span-2 lg:h-[21rem]" />
        <div className="bubble tail-br h-64 bg-surface-2 lg:h-auto" />
        <div className="bubble tail-tl h-36 bg-sun/25" /><div className="bubble tail-bl h-36 bg-coral/25" /><div className="bubble tail-tr h-36 bg-azure/25" />
      </div>
    </div>
  );
}

function FeedbackModal({ learner, texts, onClose }: {
  learner: { targetLanguage: string; nativeLanguage?: string; level: string }; texts: string[]; onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true); setError(null);
    try { setText((await api.feedback({ ...learner, texts })).feedback); }
    catch (e) { setError(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setBusy(false); }
  };

  return (
    <Modal onClose={onClose} label="Daily feedback" wide>
      <h2 className="text-2xl font-extrabold">Daily feedback</h2>
      {texts.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No practice yet today. Chat or describe a photo to get feedback.</p>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted">{texts.length} practice {texts.length === 1 ? "entry" : "entries"} today.</p>
          {!text && (
            <button onClick={run} disabled={busy} className="lift mt-5 min-h-12 rounded-full bg-sun px-6 font-bold text-night hover:bg-ink hover:text-canvas disabled:opacity-50">
              {busy ? "Reviewing…" : "Get today's feedback"}
            </button>
          )}
          <ErrorText text={error} />
          {text && <div className="bubble tail-tl mt-5 whitespace-pre-wrap bg-surface-2 p-5 text-[0.9375rem] leading-relaxed">{text}</div>}
        </>
      )}
    </Modal>
  );
}
