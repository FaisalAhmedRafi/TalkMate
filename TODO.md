# TODO

Living backlog. Agents: tick items as you finish them and add follow-ups you discover.

## Done
- [x] AGENTS.md, NIST CSF 2.0 profile (`docs/security.md`), deployment guide with go-live checklist
- [x] CI (secret scan, audit, type-check, build, migrate + smoke test) and Dependabot
- [x] Security headers on both apps; `.env` templates; `.gitignore` hardening
- [x] Upgrade Next.js 14 → 16 / React 19 and NestJS 10 → 11 / nodemailer 10 (audit clean)
- [x] Remove the leftover PostgreSQL migrations

## Before go-live
- [x] Hostinger: AI, Gmail, Google client ID, Pixabay keys and `ADMIN_EMAILS` copied from the dev env file (2026-11-12); web rebuilt with `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
- [ ] Add https://talkmate.edsol.academy to the Google OAuth client's Authorized JavaScript origins (Google Cloud console)
- [x] Production mail goes through the Hostinger mailbox `talkmate@edsol.academy` (2026-11-22), confirmed with a live sign-up; the Gmail keys were removed from the API env
- [ ] AI for public testers: create the free Cloudflare account and Workers AI token, put `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in `backend/.env` and in the Hostinger API settings, then try Chat, Sentence, Flashcards and Photo Mode with them (2026-12-25: only tested against a stand-in) and compare the real use on the Workers AI page with the free 10,000 neurons a day
- [ ] Replace the copied dev keys with separate production keys (OpenRouter) — `docs/security.md` local vs production
- [ ] Test a real sign-up on the live site (verification email arrives) and one AI mode
- [x] Hostinger (2026-11-22): the API's env vars had been wiped (503, `JWT_SECRET` missing). All 14 restored: new DB password and `JWT_SECRET`, the rest (AI, Gmail, Google, Pixabay, `ADMIN_EMAILS`) copied again from the dev env file
- [ ] Hostinger: both TalkMate sites auto-deploy from `FaisalAhmedRafi/TalkMate` `main`; `0mehedihasan/TalkMate` no longer exists. Move them to the owner's GitHub (fork/transfer the repo), and enable daily backups
- [ ] Merge `chore/security-ci-docs` into `main`: `main` still lacks `next build --webpack` and the backend `prebuild` (migrations on build)
- [x] GitHub Actions run again (seen 2026-12-25); the backend job's install was fixed the same day
- [ ] Complete the *Go-live security checklist* in `docs/guides/deployment.md`
- [ ] Protect `main` on GitHub (require the CI checks)
- [ ] Click through every mode in a browser after the framework upgrade (only login, dashboard, Chat and Explore were checked; Call/mic, Google sign-in and the Admin panel were not)
- [ ] Check on Vercel that the CSP allows everything in production (Google sign-in popup, flag images, photos); watch the browser console for CSP errors
- [ ] Choose a license (none yet — all rights reserved)

## SEO (2026-11-24)
- [x] Public landing page, `/learn` language pages, `/guides`, sitemap, robots, structured data, `noindex` behind the login
- [ ] Have a native speaker check the phrases and romanisation in `lib/languages.ts` (Bengali, Hindi, Arabic, Korean first) and read the three guides in `lib/guides.ts`; rewrite them in your own voice
- [ ] Search Console: submit `sitemap.xml`, request indexing of `/`, `/learn`, `/guides` and a few language pages; check Indexing > Pages weekly
- [ ] Write one new guide a month (real experience beats filler); bump `CONTENT_UPDATED` in `lib/site.ts` when public content changes
- [ ] Get real links to the site (edsol.academy, GitHub README, LinkedIn, communities); run PageSpeed Insights on `/` and `/learn/spanish` (the AdSense script on the landing page can slow the first paint)
- [ ] Consider keeping ads off the public marketing pages until they have more original content

## Design (premium UI pass, 2026-11-22)
- [x] Semantic colour tokens, fonts, focus/reduced-motion base, no emoji in the UI, Home/tabs/grids/landing restyled (branch `design/premium-ui`)
- [x] Public site redesign: photo and greeting hero, stacked steps, mode grid, language photo wall, guides, privacy, phone menu (2026-12-24)
- [x] Dashboard redesign: Home, Learn, Courses, Explore, Progress and Account, tab transitions, keyboard focus in pop-ups (2026-12-24)
- [x] Mode pages redesign: grids, intros, practice screens, Chat and Call of all ten modes (2026-12-24)
- [x] Light and dark mode on every page, with a switch and Account > Settings > Appearance (2026-12-25)
- [ ] Logo on dark: its violet and blue half has only about 2.4:1 contrast on the dark page (3:1 is the usual minimum for graphics). A lighter version for dark mode would fix it
- [ ] The sign-in picture (`public/login/robot/`) still shows the robot that was the old logo; replace the picture if the robot should go too
- [ ] Dark mode, older shades that miss the contrast guideline: `subtle` text (3.3 to 4.3, needs 4.5), white on the `brand-500` sign-in buttons (3.65) and the scrollbar (1.4, needs 3); values are in `frontend/theme.ts`
- [ ] Save the light/dark choice on the account too, if it should follow the learner to another device (today: per browser)
- [ ] Delete the unused `GeneratePanel`, `PhotoPanel` and `components/ui/PageHeader.tsx`
- [ ] Have a Spanish speaker check the sample chat and rating in `app/page.tsx` (`ChatDemo`, `RatingDemo`)
- [ ] Listen to the tap-to-hear greetings and phrases on real devices (Chrome, Edge, Safari, Android): voices come from the browser, and a language without one shows "No <language> voice in this browser"
- [ ] Try speaking in every mode on a real phone (Chrome on Android): the microphone was only tested with a simulated voice
- [ ] Admin panel and Account sub-pages only got the token pass
- [ ] Backend error texts reach the UI raw (e.g. "No AI key is set on the server"); map them to learner-friendly messages
- [ ] Run an axe/contrast check on the main screens

## Advertising (AdSense, 2026-11-19)
- [ ] AdSense: approve edsol.academy, then turn on Auto ads for talkmate.edsol.academy only (the code limits them to `/` and `/dashboard`)
- [ ] AdSense > Privacy & messaging: publish Google's consent message for the EEA, UK and Switzerland (required for personalised ads)
- [ ] Watch the browser console on the live site for CSP errors from ad hosts after approval
- [ ] After AdSense approval, check on the live site that ads really appear

## Premium (later)
Removed on 2026-12-25: every mode is free and everyone sees ads. To bring it back:
- [ ] Decide what Premium gives (first idea: no ads) and what it costs
- [ ] Connect a real payment provider with webhooks; only the server may turn Premium on, never a button in the browser
- [ ] Rebuild the plans page and API. The old demo code is in git commit `387cbab`: `backend/src/account/subscription.util.ts` and `account.service.ts`, `backend/src/progress/progress.service.ts` (`unlockPremium`), `frontend/components/account/SubscriptionView.tsx`
- [ ] Before switching it on, set `Progress.premium` to false for everyone and empty `Subscription`: old demo accounts would otherwise have Premium for free
- [ ] No ads for Premium: the ad script is rendered by the landing page and the dashboard, and the server does not know who is signed in, so the browser has to add it only after the account is known not to be Premium
- [ ] Reward for inviting friends (it was one free month for both), with a limit per person
- [ ] If Premium is not coming back: a migration that drops `Subscription`, `Progress.premium` and `User.referralRewarded` (deletes that data for good)

## Security (from `docs/security.md` accepted risks)
- [ ] Ad scripts run in the page, so they could read the sign-in token in `localStorage`; moving the JWT to an `httpOnly` cookie (below) also closes this
- [ ] Move the JWT from `localStorage` to an `httpOnly` cookie; revoke tokens on password change / account deletion
- [ ] Refuse to start in production when `JWT_SECRET` < 32 chars (today: warning only)
- [ ] Tighten the CSP with nonces (drop `'unsafe-inline'` scripts); the inline theme script in `app/layout.tsx` then needs the nonce or its hash
- [ ] Shared rate-limit store (Redis/DB) so limits survive restarts and span instances; per-account login lockout
- [ ] Server-side validation of scores (Sentence, Word, Flashcards, Photo) to stop XP farming
- [ ] Honour the stored privacy opt-outs or remove the switches; publish a privacy notice (data goes to Cloudflare, OpenRouter and model providers)
- [ ] Audit log for admin writes (who changed which element, when)
- [ ] Clean up unverified accounts and old archived chats/calls

## Engineering
- [ ] Add a linter (ESLint) and unit tests; run them in CI
- [ ] Remove dead code listed in `CLAUDE.md` gotcha 57 (GeneratePanel, PhotoPanel, legacy `/ai/*` routes)
- [ ] Prisma 5 → 6 when convenient
- [ ] Wire `MailService` into support messages (today they are only stored)
