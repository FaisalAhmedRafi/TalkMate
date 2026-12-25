"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, User, type LucideIcon } from "lucide-react";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/LogoMark";
import { ErrorText } from "@/components/Modal";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { api, clearToken, setToken } from "@/lib/api";
import { passwordError } from "@/lib/password";
import { CountryPicker } from "@/components/CountryPicker";
import { checkPhone } from "@/lib/phone";
import { countryByCode, mainCountry } from "@/lib/countries";

// The left illustration is split into layers (frontend/public/login/robot/) so the robot can move:
// base = the whole picture without the head, head, eyes, smile. Coordinates are in the 1306x1205 picture.
const ROBOT = "/login/robot";
const ROBOT_CSS = `
@keyframes tm-nod { 0%,100% { transform: translateY(0) rotate(0deg); } 30% { transform: translateY(12px) rotate(-1.6deg); } 65% { transform: translateY(5px) rotate(1.2deg); } }
@keyframes tm-blink { 0%,86%,100% { transform: scaleY(1); } 90% { transform: scaleY(0.08); } 94% { transform: scaleY(1); } 96% { transform: scaleY(0.08); } 98% { transform: scaleY(1); } }
@keyframes tm-glow { 0%,100% { filter: drop-shadow(0 0 3px rgba(60,140,255,.7)); } 50% { filter: drop-shadow(0 0 9px rgba(90,200,255,.95)); } }
.tm-head { transform-box: view-box; transform-origin: 985px 808px; animation: tm-nod 5s ease-in-out infinite; }
.tm-eyes { transform-box: view-box; transform-origin: 929px 663px; animation: tm-blink 5s ease-in-out infinite, tm-glow 2.6s ease-in-out infinite; }
.tm-smile { animation: tm-glow 2.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .tm-head, .tm-eyes, .tm-smile { animation: none; } }
`;
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register" | "verify">("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState<CountryCode | null>(null);
  const [dial, setDial] = useState<CountryCode | null>(null); // the country whose calling code is in front of the phone number
  const [phone, setPhone] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const dialPicked = useRef(false); // once the person picks a calling code themselves, choosing the country no longer changes it
  const phoneInput = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [code, setCode] = useState("");
  const [info, setInfo] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0); // seconds until another code may be requested
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ref, setRef] = useState<string | undefined>();
  const [remember, setRemember] = useState(false);
  const googleBtn = useRef<HTMLDivElement>(null);
  // the Google callback is registered once, so it reads the latest values through a ref
  const latest = useRef({ ref, remember });
  latest.current = { ref, remember };

  useEffect(() => clearToken(), []);

  // an invite link looks like /login?ref=ABC123: open the sign-up form with the code
  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("ref");
    if (r) { setRef(r); setMode("register"); }
  }, []);

  // after sign-up (or a login that says the email is unverified) the user types the 6-digit code we emailed
  const goVerify = (message?: string) => {
    setMode("verify"); setCode(""); setError(null); setInfo(message ?? null); setResendIn(60);
  };

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const resend = async () => {
    if (resendIn > 0) return;
    setError(null); setInfo(null);
    try {
      await api.auth.resendVerification(email);
      setInfo("A new code is on its way.");
      setResendIn(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  const phoneCheck = checkPhone(phone, dial);
  const COUNTRY_ERROR = "Please select your country.";
  const pickCountry = (c: CountryCode) => {
    setCountry(c);
    if (!dialPicked.current) setDial(c); // the phone's calling code follows the country until the person chooses another
    setError((m) => (m === COUNTRY_ERROR ? null : m));
  };
  const pickDial = (c: CountryCode) => { dialPicked.current = true; setDial(c); phoneInput.current?.focus(); };
  // leaving the phone box: show what is wrong, or tidy a good number into its national form (a "+..." number sets the code itself)
  const phoneBlur = () => {
    setPhoneTouched(true);
    if (!phoneCheck.ok) return;
    if (phone.trim().startsWith("+")) {
      // a number typed with its own "+code" sets the calling code, unless the selected one already has that code
      const code = parsePhoneNumberFromString(phoneCheck.e164)?.countryCallingCode;
      if (code && (!dial || countryByCode(dial)?.dial !== code)) { dialPicked.current = true; setDial(mainCountry(code) ?? phoneCheck.country ?? null); }
    }
    setPhone(phoneCheck.national);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (mode === "register" && (!firstName.trim() || !lastName.trim())) {
      setError("Please enter your first name and last name.");
      return;
    }
    if (mode === "register") setTriedSubmit(true);
    if (mode === "register" && !country) { setError(COUNTRY_ERROR); return; }
    if (mode === "register" && !phoneCheck.ok) { setPhoneTouched(true); phoneInput.current?.focus(); return; }
    const weak = mode === "register" ? passwordError(password) : null;
    if (weak) { setError(weak); return; }
    if (mode === "register" && password !== confirm) { setError("The two passwords don't match."); return; }
    setBusy(true); setError(null); setInfo(null);
    try {
      if (mode === "register") {
        await api.auth.register({ email, password, firstName: firstName.trim(), lastName: lastName.trim(), country: country!, phone: phoneCheck.ok ? phoneCheck.e164 : "", referralCode: ref, remember });
        setBusy(false);
        goVerify();
        return;
      }
      const { token } =
        mode === "verify"
          ? await api.auth.verifyEmail({ email, code, remember })
          : await api.auth.login({ email, password, remember });
      setToken(token, remember);
      router.replace("/dashboard");
    } catch (err) {
      if (mode === "login" && (err as { code?: string }).code === "EMAIL_NOT_VERIFIED") {
        goVerify("Your email isn't verified yet. Enter the code we emailed you.");
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong");
      }
      setBusy(false);
    }
  };

  // The official Google button is drawn at 400x40 (its largest size) and stretched to fill the styled button above it
  const fitGoogle = () => {
    const el = googleBtn.current;
    const box = el?.parentElement;
    if (!el || !box || !box.offsetWidth) return;
    el.style.transform = `scale(${box.offsetWidth / 400}, ${box.offsetHeight / 40})`;
  };
  const drawGoogle = () => {
    const g = (window as any).google?.accounts?.id;
    const el = googleBtn.current;
    if (!g || !el) return;
    el.innerHTML = "";
    g.renderButton(el, { theme: "outline", size: "large", shape: "rectangular", text: "signin_with", width: 400 });
    fitGoogle();
  };
  useEffect(() => {
    window.addEventListener("resize", fitGoogle);
    return () => window.removeEventListener("resize", fitGoogle);
  }, []);

  // Google Identity Services draws the button and hands back an ID token, which the backend verifies
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const init = () => {
      const g = (window as any).google?.accounts?.id;
      if (!g || !googleBtn.current) return;
      g.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (resp: { credential: string }) => {
          setBusy(true); setError(null);
          try {
            const { token, needsDetails } = await api.auth.google({ credential: resp.credential, referralCode: latest.current.ref, remember: latest.current.remember });
            setToken(token, latest.current.remember);
            // no country / phone on file yet: ask for them first, otherwise straight to the dashboard
            router.replace(needsDetails ? "/complete-profile" : "/dashboard");
          } catch (err) {
            setError(err instanceof Error ? err.message : "Google sign-in failed");
            setBusy(false);
          }
        },
      });
      drawGoogle();
    };
    if ((window as any).google?.accounts?.id) { init(); return; }
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = init;
    document.head.appendChild(s);
  }, [router]);

  // redraw after the verify step (where the button is hidden) or a mode change
  useEffect(() => {
    if (GOOGLE_CLIENT_ID && mode !== "verify") drawGoogle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const login = mode === "login";
  const register = mode === "register";
  const py = register ? "py-2.5" : "py-3.5"; // the sign-up form is tighter so it fits one screen without scrolling
  const input = `w-full rounded-2xl border border-line/15 bg-line/5 light:bg-surface ${py} pl-10 pr-4 text-sm text-ink outline-none placeholder:text-subtle focus:border-brand-400 focus:ring-2 focus:ring-brand-500/30`;
  const switchMode = () => { setMode(login ? "register" : "login"); setError(null); setConfirm(""); setShowPassword(false); setShowConfirm(false); };
  const eye = (shown: boolean, toggle: () => void) => (
    <button type="button" onClick={toggle} aria-label={shown ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink">
      {shown ? <EyeOff size={20} /> : <Eye size={20} />}
    </button>
  );
  const brand = <>Talk<span className="text-brand-300">Mate</span></>;
  const fade = "linear-gradient(to bottom, black 92%, transparent 100%)";

  return (
    <main className="min-h-screen bg-brand-900 text-ink lg:h-screen lg:overflow-hidden">
      {/* same as browser zoom 110%: scales every rem size (text, spacing) on this page only; removed when leaving the page */}
      <style>{"html { font-size: 110%; }"}</style>
      <div className="grid min-h-screen w-full grid-cols-1 lg:h-screen lg:min-h-0 lg:grid-cols-[1.1fr_1fr]">
        {/* left: the same on login and register, only the right side changes */}
        <section className="theme-dark relative hidden min-h-screen overflow-hidden bg-brand-700 text-snow lg:block lg:h-screen lg:min-h-0">
          <style>{ROBOT_CSS}</style>
          {/* "slice" keeps the picture covering the area like object-cover, so the layers stay lined up at any size */}
          <svg viewBox="0 0 1306 1205" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-x-0 top-0 h-[74%] w-full" style={{ maskImage: fade, WebkitMaskImage: fade }}>
            <image href={`${ROBOT}/base.webp`} width="1306" height="1205" />
            <g className="tm-head">
              <image href={`${ROBOT}/head.webp`} x="754" y="518" width="447" height="297" />
              <image className="tm-eyes" href={`${ROBOT}/eyes.webp`} x="834" y="638" width="191" height="50" />
              <image className="tm-smile" href={`${ROBOT}/smile.webp`} x="895" y="694" width="57" height="30" />
            </g>
          </svg>
          <div className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-brand-900 via-brand-800/70 to-transparent" />
          {/* a soft shade in the corner, so the blue half of the logo stands out from the violet picture */}
          <div aria-hidden="true" className="absolute left-0 top-0 h-52 w-[26rem]" style={{ background: "radial-gradient(farthest-side at 0 0, rgb(14 15 24 / 0.85), rgb(14 15 24 / 0.55) 45%, transparent)" }} />
          <div className="absolute left-7 top-6 flex items-center gap-3">
            <LogoMark className="h-11" />
            <p className="text-3xl font-bold tracking-tight">{brand}</p>
          </div>
          <div className="absolute inset-x-8 bottom-8">
            <h2 className="text-4xl font-bold leading-tight">Learn Languages<br />with <span className="text-brand-300">TalkMate</span></h2>
            <p className="mt-3 text-lg leading-snug text-ink/90">Practice. Speak. Improve.<br />Anytime, Anywhere.</p>
          </div>
        </section>

        {/* right: login / register / verify */}
        <section className={`relative flex min-h-screen items-center justify-center bg-brand-900 px-6 lg:h-screen lg:min-h-0 lg:overflow-y-auto ${register ? "py-4 lg:px-10" : "py-10 lg:px-16"}`}>
          <ThemeToggle className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-line/10 text-ink transition-colors hover:bg-line/20 light:bg-surface light:hover:bg-surface-2" />
          <form onSubmit={submit} className={`w-full ${register ? "max-w-[520px]" : "max-w-[460px]"} my-auto`}>
            <div className={`${register ? "mb-3" : "mb-5"} flex items-center gap-2 lg:hidden`}>
              <LogoMark className="h-9" />
              <p className="text-xl font-bold tracking-tight">{brand}</p>
            </div>

            <h1 className={`${register ? "text-3xl" : "text-4xl"} font-bold leading-tight tracking-tight`}>
              {login ? <>Welcome <span className="text-brand-400">back</span></> : register ? <>Create an <span className="text-brand-400">account</span></> : <>Verify your <span className="text-brand-400">email</span></>}
            </h1>
            <p className={`${register ? "mt-1" : "mt-2"} text-sm text-muted`}>
              {login ? <>Log in to continue your language learning journey with <b className="font-semibold text-brand-400">TalkMate</b>.</>
                : register ? <>Start your language learning journey with <b className="font-semibold text-brand-400">TalkMate</b>.</>
                : <>We sent a 6-digit code to <b className="text-ink">{email}</b>. It can take a minute to arrive, so check your spam folder too.</>}
            </p>
            {ref && register && <p className="mt-2 text-xs text-muted">Invite code <b>{ref}</b> applied.</p>}

            {mode !== "verify" && (
              <div className={`${register ? "mt-4 space-y-2.5" : "mt-6 space-y-3"}`}>
                {register && (
                  <div className="grid grid-cols-2 gap-3">
                    <Field icon={User}>
                      <input id="firstName" aria-label="First name" className={input} placeholder="First Name" required maxLength={60} value={firstName}
                        onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />
                    </Field>
                    <Field icon={User}>
                      <input id="lastName" aria-label="Last name" className={input} placeholder="Last Name" required maxLength={60} value={lastName}
                        onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />
                    </Field>
                  </div>
                )}
                <Field icon={Mail}>
                  <input id="email" aria-label="Email" className={input} type="email" placeholder="Email Address" required value={email}
                    onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </Field>
                {register && (
                  <>
                    <div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1.25fr] sm:gap-3">
                      <CountryPicker variant="country" compact ariaLabel="Country" placeholder="Country" value={country} onChange={pickCountry} invalid={triedSubmit && !country} />
                      <div className={`flex min-w-0 items-stretch rounded-2xl border bg-line/5 light:bg-surface transition-colors focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-500/30 ${phoneTouched && !phoneCheck.ok ? "border-danger/60" : "border-line/15"}`}>
                        <CountryPicker variant="dial" compact ariaLabel="Phone country code" value={dial} onChange={pickDial} returnFocus={false} className="flex shrink-0 border-r border-line/15" />
                        <input id="phone" ref={phoneInput} aria-label="Phone number" aria-invalid={phoneTouched && !phoneCheck.ok} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="Phone Number" required maxLength={20} value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s().-]/g, ""))} onBlur={phoneBlur}
                          className="min-w-0 flex-1 bg-transparent py-2.5 pl-3 pr-2 text-sm text-ink outline-none placeholder:text-subtle" />
                        {phoneCheck.ok && <Check size={18} aria-label="Valid phone number" className="my-auto mr-3 shrink-0 text-success" />}
                      </div>
                    </div>
                    {phoneTouched && !phoneCheck.ok && <p role="alert" className="mt-1.5 px-1 text-xs text-danger">{phoneCheck.message}</p>}
                  </div>
                  </>
                )}
                {register ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <Field icon={Lock}>
                        <input id="password" aria-label="Password" className={`${input} pr-10`} type="password" placeholder="Create Password" required minLength={8} maxLength={72}
                          value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
                      </Field>
                      <Field icon={Lock}>
                        <input id="confirm" aria-label="Confirm password" className={`${input} pr-10`} type="password" placeholder="Confirm Password" required minLength={8} maxLength={72}
                          value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
                      </Field>
                    </div>
                    <p className="text-xs leading-tight text-muted">Use minimum 8 characters with upper and lowercase letters and a number.</p>
                  </>
                ) : (
                  <Field icon={Lock} right={eye(showPassword, () => setShowPassword((v) => !v))}>
                    <input id="password" aria-label="Password" className={`${input} pr-10`} type={showPassword ? "text" : "password"} placeholder="Password" required maxLength={72}
                      value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
                  </Field>
                )}
              </div>
            )}
            {mode === "verify" && (
              <div className="mt-6">
                <input id="code" aria-label="6-digit code" className={`${input} pl-4 text-center text-2xl tracking-[0.5em] placeholder:text-sm placeholder:tracking-normal`} placeholder="6-digit code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoFocus
                  autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
              </div>
            )}

            {mode !== "verify" && (
              <div className={`${register ? "mt-3" : "mt-4"} flex items-center justify-between gap-3`}>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-ink/90">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-5 w-5 rounded accent-brand-500" />
                  Remember this device
                </label>
                {login && <Link href="/forgot-password" className="text-sm font-medium text-brand-400 hover:text-brand-300">Forgot your password?</Link>}
              </div>
            )}

            <ErrorText text={error} />
            {info && <p role="status" className="mt-3 rounded-lg bg-success/15 px-3 py-2 text-sm text-success">{info}</p>}

            <button disabled={busy} className={`${register ? "mt-3.5 py-3" : "mt-5 py-3.5"} flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 text-base font-semibold text-snow shadow-[0_8px_24px_rgba(124,77,255,0.35)] hover:bg-brand-400 disabled:opacity-50`}>
              {busy ? "Please wait…" : <>{login ? "Sign in" : register ? "Create Account" : "Verify and continue"} <ArrowRight size={20} /></>}
            </button>

            {mode === "verify" && (
              <div className="mt-4 flex items-center justify-between text-sm">
                <button type="button" onClick={resend} disabled={resendIn > 0} className="font-medium text-brand-400 hover:text-brand-300 disabled:text-subtle">
                  {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
                </button>
                <button type="button" onClick={() => { setMode("register"); setError(null); setInfo(null); }} className="text-muted hover:text-ink">
                  Use a different email
                </button>
              </div>
            )}

            {/* kept mounted (just hidden) so the Google button is not lost when the verify step opens */}
            <div className={mode === "verify" ? "hidden" : ""}>
              <div className={`${register ? "my-3" : "my-4"} flex items-center gap-3 text-xs text-muted`}>
                <span className="h-px flex-1 bg-line/15" />
                {login ? "or sign in with" : "or sign up with"}
                <span className="h-px flex-1 bg-line/15" />
              </div>

              {GOOGLE_CLIENT_ID ? (
                // the official Google button (needed to get the ID token) sits invisibly on top of a styled button, so clicks still go to Google
                <div className={`group relative ${register ? "h-[46px]" : "h-[57px]"} w-full`}>
                  <div className="pointer-events-none flex h-full w-full items-center justify-center gap-2 rounded-2xl border border-brand-400/50 bg-line/[0.03] light:bg-surface text-sm font-medium text-ink transition group-hover:bg-brand-500/10">
                    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    </svg>
                    Google
                  </div>
                  <div ref={googleBtn} className="absolute left-0 top-0 origin-top-left overflow-hidden opacity-[0.01]" style={{ width: 400, height: 40 }} />
                </div>
              ) : (
                <p className="text-center text-xs text-subtle">Google sign-in needs NEXT_PUBLIC_GOOGLE_CLIENT_ID (see CLAUDE.md).</p>
              )}

              <p className={`${register ? "mt-3" : "mt-5"} text-center text-sm text-muted`}>
                {login ? "New here? " : "Already have an account? "}
                <button type="button" onClick={switchMode} className="font-semibold text-brand-400 underline-offset-2 hover:text-brand-300 hover:underline">
                  {login ? "Create an account" : "Log in"}
                </button>
              </p>
            </div>

            <p className="mt-6 text-center text-xs text-muted">
              <Link href="/privacy" className="underline-offset-2 hover:text-ink/90 hover:underline">Privacy and cookies</Link>
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}

// an input with an icon on its left (and optionally a control on its right, e.g. the show-password eye)
function Field({ icon: Icon, right, children }: { icon: LucideIcon; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
      {children}
      {right}
    </div>
  );
}
