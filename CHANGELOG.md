# Changelog

All notable changes to this project are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning: [SemVer](https://semver.org/).

## [Unreleased]

### Changed
- Ads run on the landing page and the dashboard only (2026-12-27, frontend only): the AdSense script moved from the root layout to those two pages; opening any other page after them reloads it once, so ads do not follow.
- New logo (2026-12-25, frontend only): the TM mark replaces the robot in the public header and footer, the dashboard and mode pages, the sign-in, password and complete-profile pages, the browser tab and phone icons and the structured data. All pages draw it through `components/LogoMark.tsx` from `public/logo/talkmate.png`; `Logo.png` and `logo-mark.png` are deleted. It has no white background anywhere; on the violet sign-in picture a soft dark shade in the corner keeps its blue half readable. The phone (iOS) icon is on dark, because iOS allows no transparency.
- All ten modes are free for everyone (2026-12-25): the locks on Home, Learn and Explore, the Premium pop-up and the redirect to Home in nine modes are gone. The home page, `/learn`, the language pages, the guides, the FAQ and the privacy page say so. Ads are shown to everyone.
- Refer a friend (2026-12-25) is now only an invite link and the number of friends who joined; the free month of Premium is gone.

### Removed
- Premium, for now (2026-12-25): the Subscriptions page, "Get Premium (demo)", the plan label on Account, the "Subscription or billing" support type and the Premium card in Admin > Analytics; in the API `POST /progress/premium`, `/account/subscription` and its actions, `account/subscription.util.ts` and `premium` in the `/progress` answer. The database is unchanged: `Subscription`, `Progress.premium` and `User.referralRewarded` stay, unused. Bringing it back is planned under "Premium (later)" in `TODO.md`.
- `components/dashboard/Go.tsx` (link or lock button) and the `premium` flag of a mode in `lib/modes.ts`; nothing uses them any more.

### Fixed
- CI, backend job (2026-12-25): `NODE_ENV=production` was set for the whole job, so `npm ci` left out the build tools and the type-check stopped with "command not found" on every run. It is now set for the smoke test only.

### Added
- Cloudflare Workers AI as the main AI provider (2026-12-25, backend): with `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` set, every AI request goes to Cloudflare first (default model `@cf/google/gemma-4-26b-a4b-it`, 10,000 free neurons a day) and moves on to OpenRouter when Cloudflare is busy, used up for today, rejecting the key or not answering. A provider that is used up for today is left alone for 15 minutes at a time. Without the Cloudflare values nothing changes. No new dependency.
- Shared lessons (2026-12-25, backend): a sentence set, word lesson or flashcard deck is written by the AI once and then given to every learner with the same languages and level (new table `SharedLesson`, migration `20261225120000_shared_lessons`). Up to three versions of each are kept, so practising again, or "New words", still brings other content. An edit in the Admin panel gives a new lesson by itself.

### Changed
- Pronunciation (2026-12-25): when every word was heard and the match is near perfect, the score is 5 at once, with a short praise in the learner's own language, and the AI is not asked. All other attempts are rated by the AI as before.
- The messages for "AI is busy", "used up for today" and "no key" no longer name OpenRouter.

### Added
- Navigation icons (2026-12-25, frontend only): the sidebar and the phone tab bar have their own two-colour icon set (house, book, graduation cap, compass, bars) in the colour of each section. A part of each icon moves on hover and once when its section opens; nothing moves with reduced motion. On phones the bar now floats above the bottom edge and the icon of the open section rises out of it in a sliding bubble.
- Light mode (2026-12-25, frontend only). The whole site now has a light and a dark look: it follows the device, and a sun/moon switch in every header (in the menu on phones and practice screens) or Account > Settings > Appearance (Same as device, Light, Dark) changes it. The choice is saved in the browser and applied before the page is drawn, so there is no flash of the other theme; the new theme opens as a circle from the button, or at once with reduced motion. All colours come from one table with a dark and a light value (`frontend/theme.ts`), new tokens `night` / `snow` (text on coloured blocks) and `<tone>-deep` (vivid colours as text). `/privacy` mentions the saved choice. No new dependency, no API or database change.
- Search ranking pass (2026-11-24): `/guides` and three written guides (`/guides/<slug>`, content in `frontend/lib/guides.ts`, Article + BreadcrumbList structured data), linked from the header, footer, home page, `/learn` and every language page. Each `/learn/<language>` page now has an "at a glance" table (writing system, direction, word order), eight everyday phrases (was four), three language-specific tips, and two more FAQ entries; the page title and description name the language and the native name. `/learn` has an intro text and an ItemList.

### Changed
- Mode pages redesign (2026-12-24, frontend only): the grids, intro pages and practice screens of all ten modes now have the vivid look of the dashboard, each mode in its own colour. Grids and intros use the dashboard's navigation, so phones get the bottom tab bar there too. Chat, Debates, Characters and Roleplays share one conversation screen, and Chat and Call share their pop-ups. All of it is in the new `components/mode/`, which replaces `SentenceShell`, `ChatDialogs`, `CallDialogs`, `ReviewPanels`, `roleplay/Feedback` and Debate's own copies. What the modes do is unchanged, except: a conversation opens at its newest message, Message feedback is in the Chat menu on small screens, and Enter no longer sends while a Chinese, Japanese or Korean word is being composed.
- Dashboard redesign (2026-12-24, frontend only) in the vivid look of the public site: Home with a greeting in the target language, a phrase of the day read aloud on tap, today's 3-minute ring, streak week, level and the next exercise of the course; Learn as a coloured timeline; new Courses, Explore, Progress and Account. Each tab has its own colour and slides in the direction you move, and the address keeps the open tab after a reload. Progress has a bar chart of practice time with the daily goal and a table view. Pop-ups now keep the keyboard focus inside while open. New `components/dashboard/` and `lib/progress.ts`; the unreachable `openMode` code is gone from the dashboard page.
- Public site redesign (2026-12-24): home, `/learn`, `/learn/<language>`, `/guides`, `/guides/<slug>` and `/privacy` share a vivid look built on speech-bubble shapes and five new colour tokens (`coral`, `sun`, `mint`, `azure`, `blush`). The home hero is a wall of free Unsplash photos and greetings that are read aloud when tapped (`components/marketing/Speak.tsx`); the tutor portraits are gone from the public pages. "How it works" is three stacking cards, the ten modes a photo and picture grid, the languages a photo wall whose tile grows into the header of the language's page, and phrases on language pages have a listen button. New phone menu (`MobileMenu.tsx`), shared header and footer on `/privacy`, and an FAQ accordion that keeps one answer open at a time. All motion is off when the visitor prefers reduced motion. The `<h1>` texts, titles, descriptions, structured data and the `#modes`, `#how-it-works` and `#faq` links are unchanged. Photo sources: `docs/photo-credits.md`. `CONTENT_UPDATED` is 2026-12-24.
- Resolved the merge conflict markers committed to `main` in 86636b2 (2026-12-24; six frontend files, `CHANGELOG.md`, `CLAUDE.md`, `TODO.md`), keeping the 2026-11-24 SEO side. The web app could not compile with them.
- Sitemap (2026-11-24): `lastmod` is the fixed `CONTENT_UPDATED` date in `lib/site.ts` instead of the build time (Google ignores a date that changes on every build); the guides and `/privacy` are listed.
- Home page `<h1>` now says "Learn a language by speaking it with an AI tutor." `/privacy` title no longer repeats the brand name and has a canonical link.
- Premium UI pass on the web app (2026-11-22), keeping TalkMate's dark violet/indigo look: one palette of semantic colour tokens (`app/globals.css`, `tailwind.config.ts`) replaces the two hard-coded hex palettes; Inter + Plus Jakarta Sans via `next/font`; visible focus rings, selection colour and reduced-motion support; no emoji anywhere in the interface (line icons from `components/ui/Glyph.tsx` instead, emoji stay in the content data); new Home (greeting header, compact 3-column mode grid, level/streak card, quieter Premium card); shared `PageHeader` on Learn, Courses, Explore, Progress and Account; calmer course, Explore and Progress colours (no rainbow gradients, no solid yellow/violet blocks); mode grids and intros with a cleaner shell; practice pages on the page background; one error-banner style; landing page with a two-column hero and a sample corrected chat turn, modes in a 5-column grid.
- Public site redesign (2026-11-22): landing page with a two-column hero (sample corrected chat turn, facts row), a "Why it works" section, mode cards with icons and a Free badge, numbered steps, languages, FAQ with chevrons and a closing call-to-action panel; sticky header with Modes / How it works / Languages links; multi-column footer (brand, Languages, Practice, Company, Support) with the copyright, AI disclaimer and a "Developed by DEVAAS" credit linking to https://devaas.tech. Applies to `/`, `/learn` and `/learn/<language>`.
- Support address is now `talkmate@edsol.academy` (the Hostinger mailbox; `support@talkmate.ai` never existed): `SUPPORT_EMAIL` in `frontend/lib/site.ts`, which `SupportView` now imports instead of keeping its own copy.
- Email (2026-11-22): the API can send through any SMTP server (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, sender `MAIL_FROM`), tried before Gmail and Resend. Production now sends verification codes and reset links from the Hostinger mailbox `talkmate@edsol.academy` instead of a personal Gmail account.
- Merged `main` (public landing page, `/learn` language pages, sitemap, robots, SEO metadata, AdSense components, its CI) into the Next 16 branch (2026-11-22). `next.config.mjs` keeps the security headers and CSP and adds `noindex` on every page behind a login; `app/layout.tsx` keeps the AdSense tag and uses the new SEO metadata; `/learn/[language]` reads `params` as a Promise (Next 16); CI keeps the full pipeline and sets `NEXT_PUBLIC_SITE_URL`; local DB credentials are now `talkmate` (docker-compose and `backend/.env.example`).

### Added
- Google AdSense on the web app (2026-11-19): the `adsbygoogle.js` script and the `google-adsense-account` meta tag in `app/layout.tsx`, `public/ads.txt`, and the AdSense hosts in the CSP (`next.config.mjs`). The AdSense account is verified on edsol.academy (AdSense only accepts the root domain); EdSol itself loads no ads. Auto ads and Google's consent message (EEA, UK, Switzerland) are switched on in the AdSense account, not in code.
- Public privacy page `/privacy` (account data, AI and speech providers, advertising cookies and opt-outs), linked from the login page.
- Hosted on Hostinger: https://talkmate.edsol.academy (web) and https://talkmate-api.edsol.academy (API), each its own Node.js website, with a local MySQL database; `.hostinger/sites.json` records the targets and `docs/guides/deployment.md` §4 the settings.
- Backend `prebuild` (`scripts/prebuild.js`): generates the Prisma client and, with `MIGRATE_ON_BUILD=1`, applies migrations (Hostinger only runs `npm run build`).
- `AGENTS.md`: rules for contributors and AI agents (document every change, security first, CI green, no secrets in git, definition of done). `CLAUDE.md` points to it.
- `docs/security.md`: NIST CSF 2.0 profile (Govern / Identify / Protect / Detect / Respond / Recover), data classification, data that leaves the system, local vs production credentials, checklist for every change.
- `docs/guides/deployment.md`: Vercel + Railway + MySQL setup, environment variables, release steps and a go-live security checklist.
- CI (`.github/workflows/ci.yml`): gitleaks secret scan, `npm audit` (high+) for both apps, type-check and build for both apps, `prisma migrate deploy` on MySQL 8 and smoke tests (health, content loaded, security headers, auth required, validation, pages render).
- Dependabot for `backend/`, `frontend/` and GitHub Actions (weekly).
- `backend/.env.example` and `frontend/.env.local.example` (the README referred to them, but they did not exist).
- `npm run typecheck` in both apps; `engines.node >= 20.9`.
- Security headers on the web app (CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP; `no-store` + `noindex` on `/admin`) and on the API (`default-src 'none'` CSP, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, CORP, HSTS in production); `X-Powered-By` removed from both.
- API start-up warning when `JWT_SECRET` is shorter than 32 characters.
- Root `.gitignore`; all `.env*` files (except the templates) are ignored in both apps.
- `README.md` rewritten: badges, features, stack, architecture, setup, configuration, scripts, structure, API overview, CI, deployment, security, contributing, license.
- `CHANGELOG.md` and `TODO.md`.

### Changed
- **Security upgrades** (all high/critical `npm audit` findings fixed, 0 left in production dependencies):
  - Frontend: Next.js 14.2 → 16.4, React 18 → 19 (Next 14 has no patched release for the current advisories). Three `RefObject` prop types adjusted for React 19; `tsconfig.json` updated by Next.
  - Backend: NestJS 10 → 11 (Express 5), `@nestjs/config` 3 → 4, `@nestjs/jwt` 10 → 11, `@nestjs/throttler` 6.5, nodemailer 6 → 10.
- Frontend production build uses webpack (`next build --webpack`): Turbopack's PostCSS worker cannot start on Hostinger shared hosting.
- API sends HSTS when `PUBLIC_API_URL` is `https://` (not only with `NODE_ENV=production`, which Hostinger cannot set without dropping the build tools).
- `frontend/next.config.mjs` pins `turbopack.root` (the repo has no root `package.json`).

### Removed
- The 28 old PostgreSQL migration folders. They were left next to the MySQL baseline when the database moved to MySQL, could not run on MySQL, and made `prisma migrate deploy` fail on a fresh database.

## [0.1.0] — 2026-11-12

Initial state before this changelog: ten practice modes, accounts with email verification and Google sign-in, progress and achievements, Courses / Learn / Explore, Account pages, the Admin panel with Analytics, all content in MySQL. See `CLAUDE.md` for details.
