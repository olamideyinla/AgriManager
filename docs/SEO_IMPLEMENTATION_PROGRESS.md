# AgriManagerX — SEO/UX Implementation Progress

**Owner:** Lead engineer
**Sources:** `docs/SEO_AUDIT.md`, `docs/SEO_CONTENT_STRATEGY.md`
**Last updated:** 25 December 2026

Living backlog + progress log. Constraints honored throughout: smallest safe change per task; tests + verification before done; **no** changes to Supabase schema/RLS/auth/billing; no secrets exposed; no auto-deploy; existing functionality preserved. Items needing business sign-off or real-world assets are parked under **Blocked** rather than guessed at.

**Legend:** ✅ done · 🟡 partial · ⛔ blocked (needs business/assets/can't verify) · ⏸️ deferred (unsafe or low-ROI, with reason) · 🔜 queued (safe, mechanical)

---

## Prioritized backlog (8 focus areas)

| # | Area | Item (audit ref) | Status |
|---|---|---|---|
| 1 | Technical SEO | Canonicals, trailing-slash, sitemap, real 404s, per-URL lastmod | ✅ shipped (PR #10) |
| 1 | Technical SEO | Duplicate `SoftwareApplication` on every page (P2-4) | ⏸️ deferred (low ROI / moderate risk) |
| 1 | Technical SEO | Obsolete `keywords` meta (P3-3); `og:locale` geo (P3-6) | ⏸️ deferred (neutral impact) |
| 2 | Organic visibility | `FAQPage` on home, `WebSite`+`sameAs`, OG per-template (P1-2/P3-4/P3-5/P2-6) | ✅ shipped (PR #10/#12) |
| 2 | Organic visibility | Country guides, layer/broiler gaps, comparison pages | ⛔ needs agronomy SME |
| 3 | AI discoverability | Entity `@id` graph, `/faq` resource, `llms.txt`, intentional robots (AI crawlers) | ✅ shipped (PR #12) |
| 4 | Performance | LCP (CSS hero), code-split bundle, immutable caching | ✅ already strong (audit) |
| 4 | Performance | Lighthouse CI coverage (P3-7) | ✅ **done this cycle** |
| 4 | Performance | Redundant `CurrencyProvider` nesting (P3-1) | ⏸️ deferred (load-bearing for SSR — see note) |
| 5 | Mobile UX | Responsive layout, viewport, mobile nav | ✅ already present (audit) |
| 5 | Mobile UX | Skip-to-content link + `main` landmark (P2-7) | ✅ **done this cycle** |
| 6 | Conversion | Form labels not associated (P1-3) | ✅ **done this cycle** |
| 6 | Conversion | Primary CTAs are `<button>` not links (P1-4) | 🟡 **hero done this cycle**; rest 🔜 |
| 6 | Conversion | `demo_booked` event; Plausible funnel | ✅ shipped (PR #11); GA4 ⛔ |
| 6 | Conversion | Demo self-scheduling (P2-8) | ⛔ product decision |
| 7 | Trust/credibility | Unsubstantiated "4.6/5" rating (P1-1) | ⛔ business approval |
| 7 | Trust/credibility | Real product screenshots/video (P1-5) | ⛔ needs real assets |
| 7 | Trust/credibility | Verifiable testimonials + `Review` schema (P2-3) | ⛔ needs real data |
| 7 | Trust/credibility | Named `Person` authors + bios (P2-2) | ⛔ needs real people |
| 8 | Ag content quality | New guides/calculators/benchmarks hub | ⛔ needs agronomy SME |
| — | Ops | Marketing error monitoring / Sentry (P2-9) | ⛔ needs Sentry DSN |

---

## A. Implemented this cycle

### A1 · P1-3 — Form labels now associated with inputs ✅ (Conversion + Mobile UX)
- **Problem:** On the shared contact/demo form, `<label>`s had no `htmlFor`/`id`, so screen readers couldn't announce fields and tapping a label didn't focus its input — friction on the primary demo/contact funnel (WCAG 1.3.1 / 3.3.2 failure).
- **Files:** `src/features/landing/components/ContactSection.tsx` (used by `/contact` and `/demo`).
- **Solution:** Added `id` to every input/textarea and matching `htmlFor` on each label; added `aria-invalid` + `aria-describedby` wiring each error message to its field; associated the arithmetic-captcha input via `aria-labelledby`. No logic/validation/honeypot changes.
- **Tests:** Extended `ContactSection.test.tsx` with an accessibility test using `getByLabelText` (only resolves when associations are correct) for name/email/phone/message/captcha. **3/3 pass.**
- **Verified:** `tsc` clean; full suite 336 pass; honeypot/captcha/submit behavior unchanged.
- **Result:** Every field is now programmatically labelled; errors are announced. No visual change.

### A2 · P1-4 — Primary CTAs as real links (hero) 🟡 (Conversion + a11y + SEO)
- **Problem:** CTAs were `<button onClick={navigate()}>`, so users couldn't cmd/middle-click to open in a new tab, there was no `href` for assistive tech/prefetch, and the destinations weren't crawlable anchors.
- **Files:** `src/features/landing/components/HeroSection.tsx` (this cycle).
- **Solution:** Converted the hero's "Get Started Free" (→ `/auth/signup`) and "Book a Demo" (→ `/demo`) to React Router `<Link>`, keeping the `trackEvent` call on `onClick` and identical styling. Removed the now-unused `useNavigate`.
- **Tests:** full suite (336 pass); build verified the prerendered homepage now emits `<a href="/auth/signup">` and `<a href="/demo">`.
- **Verified:** Renders/hydrates correctly (prerender build exit 0); tracking still fires on click; `/demo` is now a crawlable internal link.
- **Result:** Hero CTAs are real links. **Remaining (🔜, same mechanical change):** `FinalCTA.tsx`, `PricingSection.tsx`, `HowItWorks.tsx`, `SeoLandingPage.tsx`, `GeoLandingPage.tsx`, `ArticlePage.tsx`, `FeaturesPage.tsx`, `AboutPage.tsx` — queued as a follow-up PR to keep this diff small and reviewable.

### A3 · P2-7 — Skip-to-content link + `main` landmark ✅ (Mobile UX / a11y)
- **Problem:** No "skip to content" link; keyboard users had to tab through the whole nav on every page.
- **Files:** `LandingNav.tsx` (skip link), `LandingLayout.tsx` + `LandingPage.tsx` (`<main id="main">`).
- **Solution:** Added a visually-hidden-until-focused `<a href="#main">Skip to content</a>` as the first focusable element (wrapped nav in a fragment), and gave both `<main>` landmarks `id="main"`.
- **Tests:** full suite (336 pass); build verified `href="#main"` and `id="main"` present in the prerendered homepage.
- **Verified:** No visual change until keyboard focus; nav renders/hydrates unchanged.
- **Result:** Keyboard users can jump straight to content on every marketing page.

### A4 · P3-7 — Lighthouse CI coverage ✅ (Performance)
- **Problem:** Lighthouse CI (`.lighthouserc.json`, used by `deploy-staging.yml`) tested only the homepage, 1 run — regressions on other templates went uncaught.
- **Files:** `.lighthouserc.json`.
- **Solution:** Expanded `url` to 6 representative templates (home, pricing, a vertical, the calculators hub, `/faq`, an article) and `numberOfRuns` 1 → 3. Thresholds left as `warn` (non-blocking; the job is `continue-on-error`), so this can't break deploys.
- **Tests:** JSON validated; it's config-only (no app code).
- **Verified:** Valid JSON; the added paths are all prerendered in `dist` (served by `serve dist`).
- **Result:** Lighthouse now samples the main page types each staging deploy. *(Note: a duplicate `lighthouserc.json` also exists; `lhci` uses `.lighthouserc.json` by precedence. Removing the duplicate is a safe cleanup left for a follow-up to avoid changing behavior speculatively.)*

---

## B. Already shipped earlier this session (for context)
Reconciled against the audit so this backlog is complete:
- **P1-2** homepage `FAQPage`, **P2-1** real 404s, **P2-5** per-URL sitemap `lastmod`, **P2-6** per-template OG images, **P3-4** `Organization.sameAs`, **P3-5** `WebSite` schema, trailing-slash + canonical correctness — PRs #10/#12.
- **AI/entity:** `@id` entity graph (Organization/WebSite/SoftwareApplication), `/faq` resource, intentional AI-crawler robots policy, `llms.txt` — PR #12.
- **Conversion:** `demo_booked` event — PR #11.
- All of the above are merged **and deployed** (verified live).

---

## C. Blocked — require business approval, real assets, or can't be safely verified ⛔
> Per instructions, stopped here rather than fabricate. Each needs a decision/input from you.

1. **P1-1 "Rated 4.6/5 by current users"** (`HeroSection.tsx`). No verifiable source. **Decision needed:** either supply real review data (then we add compliant `Review`/`aggregateRating` to the `#software` entity) or approve softening the copy to a defensible claim. We will **not** add rating schema without genuine reviews.
2. **P1-5 Real product screenshots / demo video.** Needs actual exported screenshots/video from the app. Can't fabricate. Once provided, we'll add them (compressed, dimensioned, `alt`) and set `SoftwareApplication.screenshot`.
3. **P2-2 Named `Person` authors + bios** for the 32 articles. Needs real people/credentials. Can't invent authorship.
4. **P2-3 Verifiable testimonials + `Review` schema.** Needs real, attributable customer quotes (name/farm/consent).
5. **P2-8 Demo self-scheduling.** Product decision (embed a scheduler vs. the current request form).
6. **P1-6 GA4 / full funnel.** Needs a GA4 Measurement ID (`VITE_GA4_MEASUREMENT_ID`) + confirmation Plausible counts SPA navigations (requires a live browser session to verify).
7. **P2-9 Marketing error monitoring.** Needs a Sentry DSN for the marketing bundle (currently blank/app-only).
8. **Agricultural content** (strategy §7/§9: country start-up guides, layer/broiler/crop specifics, benchmarks hub, comparison pages). These must be **original, accurate agronomy** — writing them without a subject-matter expert risks fabricating farming facts/figures, which the audit and strategy both forbid. **Recommend:** SME-authored drafts; we provide the page scaffolding + schema once copy exists.

---

## D. Deferred with rationale ⏸️
- **P2-4 Duplicate `SoftwareApplication` schema.** Audit rates it "mostly harmless." A correct fix means removing it from the shared shell and re-adding it per-primary-page (home/pricing) — a prerender-touching refactor whose risk outweighs the low benefit. Not the smallest safe change; deferred.
- **P3-1 Redundant `CurrencyProvider`.** **Not actually redundant:** `src/prerender/entry-server.tsx` does not wrap pages in `CurrencyProvider`, so `LandingPage`'s inner provider is load-bearing for homepage prerender. Removing it would break SSR. Correct fix (move provider into entry-server) is a refactor with no user-facing benefit — deferred.
- **P3-2 dead `src/assets/hero.png`**, **P3-3 `keywords` meta**, **P3-6 `og:locale`.** Trivial/neutral; batched for a future housekeeping PR to avoid noise now.

---

## E. Next safe actions (queued 🔜)
1. Convert the remaining CTAs to `<Link>` (file list in A2) — one focused PR.
2. Housekeeping PR: remove dead `hero.png`, drop obsolete `keywords` meta, remove duplicate `lighthouserc.json`.
3. (If approved) P2-4 schema de-dup as a deliberate prerender change with before/after validation.

---

## Verification summary (this cycle)
- `tsc --noEmit`: clean · `eslint` (changed files): 0 errors · `vitest run`: **336 passed, 1 skipped** (+1 new a11y test) · `npm run build:production`: exit 0, all routes prerender, a11y/CTA changes present in output.
- **Not deployed** (per instructions). Changes are committed to a branch for review.
