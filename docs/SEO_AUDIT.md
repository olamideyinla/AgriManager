# AgriManagerX — Technical SEO, AI-Search, UX & Conversion Audit

**Site:** https://www.agrimanagerx.com
**Audited:** 24 December 2026
**Auditor role:** Senior technical SEO / SaaS growth / UX / full-stack engineering
**Scope:** Full codebase inspection + live crawl verification of public pages. No production code, DB schema, auth, billing, or Supabase policy was modified.

---

## 1. Executive summary

AgriManagerX is in **far better technical-SEO shape than a typical React SPA.** The team has already solved the single biggest problem that sinks most SPA marketing sites — client-only rendering — with a custom Vite SSR prerender pipeline that writes real, content-complete static HTML per route, correct per-page `<title>`/description/canonical/`og:url`, inline JSON-LD, a generated sitemap, a generated `llms.txt` for AI search, and an `app.html` shell that keeps authenticated routes `noindex`. Live verification confirms all of this is deployed and working.

Because the foundation is sound, the remaining opportunities are **incremental, not structural.** There are **no P0 "site is invisible to Google" issues.** The highest-value work is: (a) closing a few structured-data and credibility gaps that directly affect AI-search citation and conversion, (b) fixing a real accessibility defect in the lead form, (c) making primary CTAs real links, and (d) adding genuine product proof (screenshots, substantiated reviews, named authors) to lift both E-E-A-T and conversion.

**Issue count:** P0 = 0 · P1 = 6 · P2 = 9 · P3 = 7

### What is already excellent (do not "fix")
- **Per-route prerendering** (`scripts/prerender.mjs` + `src/prerender/entry-server.tsx`) — crawlers and first paint get full content per URL. Verified live: `/poultry-farm-management-software` serves its own `<title>`, canonical, and body HTML; `/dashboard` correctly serves the `noindex` `app.html` shell.
- **Canonical / og:url correctness** — a dedicated `updateCanonicalUrl` hook plus prerender-time rewriting means no "every page canonicalises to home" bug.
- **Single source of truth** for routes → sitemap → `llms.txt` → prerender manifest, so they cannot drift. Sitemap live = **81 URLs**.
- **Content depth** — 10 vertical pages, 6 country pages (genuinely differentiated, not doorway pages), 9 calculators, 40 knowledge-centre articles. Strong topical authority for African farm-software queries.
- **AI-search readiness** — `llms.txt` is live (HTTP 200) and curated by section. Few competitors have this.
- **LCP-conscious hero** — the phone mockup is pure CSS/HTML, not a hero image; fonts load non-render-blocking; pages hydrate rather than repaint.
- **Lean marketing bundle** — heavy libs (jsPDF 420 KB, html2canvas, Recharts) are code-split into the app bundle and are **not** loaded on marketing pages.

### What could not be verified (tooling limits)
| Area | Why | How to close the gap |
|---|---|---|
| Real Core Web Vitals (field data) | No access to Google Search Console / CrUX / PageSpeed field data from here | Pull CrUX + GSC Core Web Vitals report |
| Actual Lighthouse scores | No headless browser run in this environment | Run `lhci`/PageSpeed on key templates (home, a vertical page, an article) |
| Current index coverage & impressions | No GSC API access here | Check GSC Coverage, Sitemaps, and Performance reports |
| Whether Plausible fires pageviews on client-side (SPA) navigations | Requires live browser session | Verify in Plausible Realtime by navigating between marketing pages |
| Real conversion/funnel numbers | Analytics not queryable here | Instrument + read in Plausible/GA4 (see P1-6) |
| Contrast ratios / full WCAG audit | No rendering/axe run here | Run axe DevTools / Lighthouse a11y on each template |

> Per the repo's own memory notes, Search Console sitemap submission and indexing re-requests were already done after a prerender fix. This audit assumes those are in place and focuses on what the code shows.

---

## 2. Architecture & implementation overview

| Aspect | Finding |
|---|---|
| **Framework** | React 19 + TypeScript, Vite 8 (rolldown-vite), React Router 7, Tailwind 3, Zustand, TanStack Query, Dexie (offline), Supabase backend. |
| **Architecture** | Dual-bundle SPA. `index.html` → `src/marketing/mount.tsx` (lean marketing bundle, hydrates prerendered HTML). `app.html` → `src/app/mount.tsx` (authenticated app, `noindex`). `src/marketing/paths.ts` decides which bundle loads per path. |
| **Routing** | `src/marketing/MarketingApp.tsx` — `BrowserRouter`; marketing routes eager-imported (no lazy) so hydration matches prerender. Routes generated from config: `SEO_PAGES`, `GEO_PAGES`, `CALCULATORS`, `ARTICLES`. |
| **Public marketing pages** | `/`, `/features`, `/pricing`, `/about`, `/contact`, `/demo`, `/partners`, `/partners/apply`, `/privacy`, `/terms`, `/solutions/{livestock,crops,machinery}`, 10 `*-software` verticals, 6 `farm-management-software-{country}` pages, `/farm-calculators` + 9 calculators, `/blog` + categories + 40 articles. |
| **Auth routes** | `/auth/*`, `/dashboard`, etc. — served via `app.html` (`noindex, nofollow`); `/auth/signin`, `/auth/signup` explicitly allowed in robots + sitemap as branded-search targets. |
| **SEO implementation** | Prerender rewrites head per route; client hooks `usePageMeta` / `usePageTitle` / `updateCanonicalUrl` keep SPA navigations correct. |
| **Metadata config** | Static defaults in `index.html`; per-page titles/descriptions in `config/*.ts`, mirrored in the prerender manifest (`entry-server.tsx`). |
| **Sitemap** | Generated at build from prerendered routes → `dist/sitemap.xml`. |
| **robots.txt** | `public/robots.txt`, allow-by-default with explicit app-route `Disallow`s. |
| **Canonicals** | Correct per-route (prerender + hook). |
| **Structured data** | `SoftwareApplication` + `Organization` in `index.html` (on every page); per-page `BreadcrumbList`, `SoftwareApplication`, `FAQPage` on verticals/geo/calculators; `Article` + `BreadcrumbList` on blog. |
| **Image optimisation** | Essentially **no raster content images** on marketing pages (CSS mockups + emoji + inline SVG). `og-image.png` (99 KB) present. `src/assets/hero.png` exists but is **unused**. |
| **Mobile** | Tailwind responsive utilities throughout; `viewport-fit=cover`; mobile nav present. |
| **Performance** | Code-split; heavy libs isolated to app bundle; fonts non-blocking; immutable asset caching in `vercel.json`. |
| **Accessibility** | Breadcrumb `aria-label`s, decorative elements `aria-hidden`, honeypot `aria-hidden`. Gaps: no form label association, no skip link, nav-CTAs are buttons. |
| **Analytics** | Plausible **live** (`data-domain=agrimanagerx.com`); GA4 wired but **disabled** (`VITE_GA4_MEASUREMENT_ID` blank); Sentry wired but **disabled in prod** (`VITE_SENTRY_DSN` blank) and only in the app bundle. |

---

## 3. Findings

Each finding: **Description · Evidence · Severity · SEO impact · Conversion impact · Recommended solution · Files.**

---

### P1 — High

---

#### P1-1 · Unsubstantiated "4.6/5" rating with no review schema — credibility risk + missed rich result
**Description.** The hero renders a visible badge "★★★★★ Rated 4.6/5 by current users," but there is **no `aggregateRating`/`Review` structured data anywhere**, and no visible source for the number. This is both a trust liability (an unverifiable claim) and a missed opportunity for review rich results — *if* real reviews exist to back it.
**Evidence.** `src/features/landing/components/HeroSection.tsx:20-23` renders the badge. `grep aggregateRating|ratingValue|reviewCount` across `src/`, `public/`, `index.html` → **zero matches**.
**Severity.** High.
**SEO impact.** No review stars in SERPs; Google increasingly scrutinises self-serving ratings — an on-page claim with no substantiation can erode trust signals and, if marked up incorrectly later, risk a structured-data manual action.
**Conversion impact.** A specific rating with no proof reads as fabricated to savvy B2B buyers and can *reduce* trust rather than build it.
**Recommended solution.** Either (a) collect real reviews (e.g. a testimonials/reviews source or a third-party platform) and add compliant `Review`/`aggregateRating` markup tied to the `SoftwareApplication` entity, linking the on-page number to that source; or (b) if the number is not yet substantiated, soften the claim to something defensible (e.g. "Loved by farms across Africa") until real data exists. Do **not** add `aggregateRating` schema without genuine reviews.
**Files.** `src/features/landing/components/HeroSection.tsx`; `src/features/landing/config/testimonials.ts`; `index.html` (schema) or a shared schema helper.

---

#### P1-2 · Homepage FAQ has no `FAQPage` structured data
**Description.** The homepage renders a full FAQ section, but unlike the vertical/geo/calculator pages it emits **no `FAQPage` JSON-LD**. The single most important page is leaving an AI-search/rich-result signal on the table.
**Evidence.** `src/features/landing/LandingPage.tsx:35` renders `<FAQSection />`; `grep JsonLd|FAQPage|schema src/features/landing/components/FAQSection.tsx` → **no matches**. Compare `SeoLandingPage.tsx:68-76` which does emit `FAQPage`.
**Severity.** High.
**SEO impact.** Loses FAQ rich-result eligibility and a highly quotable Q&A block for AI answer engines (ChatGPT/Perplexity/Gemini/AI Overviews) on the top page.
**Conversion impact.** Indirect — more SERP real estate and more AI citations → more qualified traffic.
**Recommended solution.** Lift the homepage FAQ content into a config array and render a `FAQPage` `JsonLd` block (reuse the existing `JsonLd` component and the pattern from `SeoLandingPage`).
**Files.** `src/features/landing/components/FAQSection.tsx`; optionally a `config/homeFaqs.ts`.

---

#### P1-3 · Form labels are not associated with inputs (WCAG failure in the lead/demo form)
**Description.** In the shared contact/demo form, `<label>`s neither wrap their input nor use `htmlFor`/`id`. Screen readers cannot announce which field is which; clicking a label does not focus its input.
**Evidence.** `src/features/landing/components/ContactSection.tsx:190-246` — e.g. the Email block has `<label class="...">Email *</label>` followed by a sibling `<input type="email">` with no `id`/`htmlFor`. Same for name, phone, message, and the captcha. This is the form behind **both** `/contact` and `/demo` (`DemoPage.tsx:77`).
**Severity.** High (accessibility + conversion on a primary funnel).
**SEO impact.** Accessibility is a quality/best-practices signal; broken labels drag Lighthouse a11y/best-practices scores.
**Conversion impact.** Direct — this is the **demo-booking and contact funnel**. Harder-to-use forms (no label-click focus, poor screen-reader support, mobile mis-taps) depress completion, hurting objectives 5 (demo bookings) and 3/7.
**Recommended solution.** Add `id` to each input and `htmlFor` to each label (or wrap the input inside the label). Add `aria-invalid` + `aria-describedby` tying each error `<p>` to its field. Keep the honeypot and captcha logic unchanged.
**Files.** `src/features/landing/components/ContactSection.tsx`.

---

#### P1-4 · Primary CTAs are `<button onClick=navigate>` instead of real links
**Description.** Every primary CTA ("Get Started Free," "Book a Demo," plan CTAs) is a `<button>` that calls `navigate()`. These are not anchors, so: users can't cmd/ctrl-click or middle-click to open in a new tab, can't right-click → copy link, there is no `href` for assistive tech or prefetch, and the destinations are invisible to crawlers (lesser concern since `/auth/*` is `noindex`).
**Evidence.** `HeroSection.tsx:35-52`, `FinalCTA.tsx:24`, `HowItWorks.tsx:68`, `PricingSection.tsx:122/173/208`, `SeoLandingPage.tsx:102-113`, `ArticlePage.tsx:139-147`, `FeaturesPage.tsx:86`, `AboutPage.tsx:141`.
**Severity.** High (UX/conversion), Low (SEO).
**SEO impact.** Low — targets are `noindex` auth routes, so little crawl-equity loss; but `/demo` and marketing targets *are* indexable and benefit from being real links.
**Conversion impact.** Direct — power users and multi-tasking buyers routinely open pricing/signup in a new tab; buttons silently break that, and break browser affordances buyers expect. Real `<a>` CTAs typically lift click-through.
**Recommended solution.** Render CTAs as React Router `<Link>` (or `<a href>`) styled as buttons, and attach the `trackEvent` call to `onClick` (navigation still works, analytics still fires). Keep `navigate()` only where a side effect must precede navigation.
**Files.** All components listed above; consider a shared `CtaLink` component.

---

#### P1-5 · No real product screenshots or demo video anywhere — E-E-A-T & conversion gap
**Description.** The marketing site contains **zero raster product imagery**. All "product" visuals are hand-built CSS mockups (the hero phone) and emoji. For B2B software, buyers and AI answer engines both look for evidence the product is real and polished.
**Evidence.** `grep "<img" src/features/{landing,blog,calculators,partners} src/marketing` → **no matches**; only inline SVGs. `src/assets/hero.png` exists but is **not imported anywhere**.
**Severity.** High (credibility/conversion), Medium (SEO).
**SEO impact.** No images to rank in Google Images; thinner `ImageObject`/screenshot signals for `SoftwareApplication`; less engaging SERP/social previews (one generic OG image for all pages).
**Conversion impact.** Direct — "show, don't tell" is the strongest driver for software signups/demos. A screenshot-free site reads as early-stage/unproven and depresses objectives 4–7.
**Recommended solution.** Add 3–5 real, compressed screenshots (AVIF/WebP + fallback) of the dashboard, daily entry, and reports; add `width`/`height`, descriptive `alt`, and `loading="lazy"` (eager for any above-the-fold). Reference the real screenshot in the `SoftwareApplication` `screenshot` field instead of `og-image.png`. Consider a short embedded demo video (with `VideoObject` schema) on `/demo` and `/features`. Remove the dead `hero.png` or put it to use.
**Files.** `src/features/landing/components/HeroSection.tsx`, `FeaturesSection.tsx`, `src/features/landing/DemoPage.tsx`, `FeaturesPage.tsx`; `index.html` schema; `src/assets/`.

---

#### P1-6 · Conversion analytics is thin: SPA pageviews unverified, no funnel/GA4
**Description.** Only Plausible's default script is loaded and GA4 is disabled. The default Plausible script's handling of client-side (pushState) navigations should be verified — if marketing→marketing navigations aren't counted, funnel data is understated. CTA clicks fire `'CTA Click'`, but there's no evidence of a defined conversion goal chain (view → CTA → signup-start → signup-complete → paid) because signup completes in the `noindex` app bundle.
**Evidence.** `vite.config.ts:20-30` injects only `plausible.io/js/script.js`; `.env.production` has `VITE_GA4_MEASUREMENT_ID=` (blank). `shared/utils/analytics.ts` + `core/services/analytics.ts` fan out to both providers but only Plausible is configured. CTA events: `trackEvent('CTA Click', …)` throughout; form success: `'Contact Form Submitted'`.
**Severity.** High (you can't improve objectives 3–6 without measuring them).
**SEO impact.** None directly; good measurement guides SEO prioritisation.
**Conversion impact.** Direct — without a verified funnel you cannot attribute which pages/CTAs drive signups vs demos, so optimisation is guesswork.
**Recommended solution.** (1) Confirm Plausible counts SPA navigations (use the pushState-aware script variant if not). (2) Define Plausible goals/GA4 events for the full funnel and fire a `sign_up_started`/`sign_up_completed` event from the app bundle so marketing attribution closes. (3) Optionally enable GA4 for acquisition/demographic data. (4) Tag demo-form submissions (already tagged `source: 'demo'`) as a distinct goal.
**Files.** `vite.config.ts`, `.env.production`, `src/core/services/analytics.ts`, app signup flow (do not change auth logic — only add an analytics event).

---

### P2 — Medium

---

#### P2-1 · Soft 404s — invalid marketing-pattern URLs return HTTP 200
**Description.** A non-existent URL that matches a marketing pattern (e.g. `/nonexistent-software`) returns **200** with the `noindex` app shell and a client-side redirect home, instead of a real 404.
**Evidence.** Live: `curl -I https://www.agrimanagerx.com/nonexistent-software` → `status=200`. `MarketingApp.tsx:90-97` `HandoffToApp` redirects unknown marketing-pattern paths to `/` client-side; unmatched paths fall to `app.html`.
**Severity.** Medium.
**SEO impact.** Soft 404s waste crawl budget and can get mistakenly indexed; Google prefers a genuine 404/410 for dead URLs.
**Conversion impact.** Minor (brief confusing redirect).
**Recommended solution.** Add a real 404 route/page returning proper not-found UX, and configure Vercel to serve it with a 404 status for unmatched routes (a dedicated `404.html` or a routing rule). At minimum, a branded 404 with helpful links reduces bounce.
**Files.** `vercel.json`, `src/marketing/MarketingApp.tsx`, new `NotFoundPage`.

---

#### P2-2 · Blog E-E-A-T: all 40 articles authored by a generic "Team," schema'd as Organization
**Description.** Every article's author is the string `"The AgriManagerX Team"`, emitted as an `Organization` author with no bio, credentials, or author page. Agricultural "how to" content competes on expertise/trust.
**Evidence.** `src/features/blog/content.ts:59` `const AUTHOR = 'The AgriManagerX Team'`; `ArticlePage.tsx:86` `author: { '@type': 'Organization', name: article.author … }`.
**Severity.** Medium.
**SEO impact.** Weaker E-E-A-T for YMCA-adjacent agri advice; AI engines favour attributable, credentialed sources. No author entity to build authority around.
**Conversion impact.** Indirect — credible bylines lift trust in the brand's domain expertise.
**Recommended solution.** Introduce real named authors (`Person` with `name`, `jobTitle`, short bio, optional `sameAs`), even 1–2 subject-matter experts. Add author bylines + lightweight author pages. Keep "reviewed by" if a team edits.
**Files.** `src/features/blog/content.ts`, `src/features/blog/ArticlePage.tsx`.

---

#### P2-3 · Testimonials are not verifiable and lack Review schema
**Description.** Testimonials use first-name + last-initial and a farm descriptor (e.g. "Chidi O. — Mixed farm, Ibadan"), with no company, link, or photo, and no `Review` markup.
**Evidence.** `src/features/landing/config/testimonials.ts:23-24` etc.
**Severity.** Medium.
**SEO impact.** No `Review` rich-result signal; low third-party trust signal for AI engines.
**Conversion impact.** Anonymised testimonials convert far weaker than named, photographed, linkable ones.
**Recommended solution.** With permission, use full names, farm/business names, locations, and photos; where possible link to a real profile. Add compliant `Review` markup tied to the product entity (coordinate with P1-1).
**Files.** `src/features/landing/config/testimonials.ts`, `Testimonials.tsx`, schema helper.

---

#### P2-4 · Duplicate `SoftwareApplication` + `Organization` schema on every page
**Description.** Because the prerender uses `dist/index.html` as the shell for *all* routes, the homepage's `SoftwareApplication` (with its specific offers) and `Organization` JSON-LD are injected into **every** prerendered page's `<head>`, in addition to each page's own body JSON-LD. On e.g. an article page this means a `SoftwareApplication` entity with homepage offers plus an `Article` entity.
**Evidence.** `index.html:60-120` defines both blocks; `scripts/prerender.mjs:129-154,199` splices the full shell per route. Live spot-check shows two `application/ld+json` blocks on the homepage; the shell copies carry to subpages.
**Severity.** Medium (mostly harmless, slightly noisy).
**SEO impact.** `Organization` sitewide is fine/recommended; a full `SoftwareApplication` with offers on unrelated pages (articles, privacy) is redundant and can muddy entity understanding, though Google generally tolerates it.
**Conversion impact.** None.
**Recommended solution.** Keep `Organization` (ideally `WebSite` + `Organization`) sitewide; move the detailed `SoftwareApplication`+offers block to only the pages where it's the primary entity (home, pricing, verticals). Simplest: strip the `SoftwareApplication` block from the shared shell and emit it via `JsonLd` on the specific pages.
**Files.** `index.html`, `scripts/prerender.mjs`, relevant page components.

---

#### P2-5 · Sitemap `lastmod` is the build date for every URL
**Description.** All sitemap entries get `lastmod = today` at build time, so 40 articles and all pages always share one date and "change" on every deploy.
**Evidence.** `scripts/prerender.mjs:270,300` — single `today` applied to all URLs.
**Severity.** Medium.
**SEO impact.** `lastmod` becomes meaningless/untrusted; Google may discount it. Real per-article `dateUpdated` exists in content but isn't used in the sitemap.
**Conversion impact.** None.
**Recommended solution.** Pass true last-modified per URL — articles already carry `datePublished`/`dateUpdated` in `content.ts`; use those, and a stable date for evergreen pages (only bump when content actually changes).
**Files.** `scripts/prerender.mjs`, `src/prerender/entry-server.tsx` (surface per-route `lastmod`), `src/features/blog/content.ts`.

---

#### P2-6 · One generic OG/Twitter image for the entire site
**Description.** Every page shares `/og-image.png`. There are no per-template social images and no `twitter:site`/`twitter:creator`.
**Evidence.** `index.html:21,32`; prerender rewrites og:title/description per route but not og:image; `ArticlePage.tsx:92` uses `og-image.png` for article schema too.
**Severity.** Medium.
**SEO impact.** Minor; mainly social/AI preview quality.
**Conversion impact.** Weaker share CTR from social/WhatsApp (a key African distribution channel).
**Recommended solution.** Generate per-category OG images (reuse `scripts/generate-og-image.mjs`) — at least distinct images for verticals, calculators, and blog. Add `twitter:site`. For WhatsApp specifically, ensure OG image + title/description are compelling since that's a primary sharing surface.
**Files.** `scripts/generate-og-image.mjs`, `scripts/prerender.mjs`, `index.html`, `ArticlePage.tsx`.

---

#### P2-7 · No skip-to-content link; keyboard/landmark navigation incomplete
**Description.** No "skip to main content" link; not all pages wrap content in a `<main>` landmark (homepage does via `LandingPage`, but prerendered sub-templates use `LandingLayout` — verify each exposes `main`).
**Evidence.** `grep skip src/features/landing` → none. `LandingPage.tsx:24` has `<main>`; template pages rely on `LandingLayout` (should be confirmed to render a `main` landmark).
**Severity.** Medium (accessibility).
**SEO impact.** Best-practices/a11y score factor.
**Conversion impact.** Keyboard and screen-reader users hit friction.
**Recommended solution.** Add a visually-hidden-on-blur skip link in `LandingLayout`/nav targeting `#main`; ensure every template renders a single `<main id="main">`.
**Files.** `src/features/landing/components/LandingLayout.tsx`, `LandingNav.tsx`.

---

#### P2-8 · Demo flow is a request form, not a scheduler — friction for objective 5
**Description.** "Book a Demo" submits a generic message and promises a reply "within one business day" rather than letting the prospect pick a time. The form fields (name/email/phone/message) also don't match the page's prompt (farm name, enterprise type, size, headache).
**Evidence.** `DemoPage.tsx:67-78` embeds the generic `ContactSection`; `ContactSection.tsx` fields are name/email/phone/message only; demo tagged via `[Demo request]` prefix.
**Severity.** Medium.
**SEO impact.** None.
**Conversion impact.** Direct — every extra step/day of latency between intent and booking loses demos. Self-scheduling typically lifts booked-demo rate materially.
**Recommended solution.** Offer instant scheduling (an embedded scheduler or at least structured fields: enterprise type, herd/flock size, country/timezone, preferred times) so the "within one business day" gap shrinks. Keep the simple form as fallback for low-connectivity users.
**Files.** `src/features/landing/DemoPage.tsx`, `src/features/landing/components/ContactSection.tsx` (or a dedicated demo form).

---

#### P2-9 · Marketing pages have no error monitoring; verify prerender-failure fallback in prod
**Description.** Sentry is only initialised in the app bundle and is disabled in prod (`VITE_SENTRY_DSN` blank). Marketing JS errors (which could break CTAs/forms) are invisible. Separately, the prerender script swallows per-route failures and falls back to the clean SPA shell — safe, but a silently un-prerendered page would quietly lose its SEO content.
**Evidence.** `src/app/mount.tsx:16` Sentry only; `.env.production` `VITE_SENTRY_DSN=`; `prerender.mjs:205-208,309-312` logs+swallows failures.
**Severity.** Medium.
**SEO impact.** A silently failed prerender = a page served as empty SPA shell to crawlers with no alert.
**Conversion impact.** Unmonitored marketing-JS errors can silently break the signup/demo CTAs.
**Recommended solution.** Enable Sentry (or a lightweight error beacon) for the marketing bundle in prod; fail the CI build (or alert) if any expected route fails to prerender, rather than only logging.
**Files.** `src/marketing/mount.tsx`, `.env.production`, `scripts/prerender.mjs`, CI workflow in `.github/workflows`.

---

### P3 — Low

---

#### P3-1 · Redundant `CurrencyProvider` nesting
**Description.** `MarketingApp.tsx:39` wraps everything in `CurrencyProvider`, and `LandingPage.tsx:21` wraps itself again. Harmless but dead nesting.
**Evidence.** Both files cited.
**Severity.** Low. **SEO/Conversion impact.** None (micro-perf only).
**Recommended solution.** Remove the inner provider in `LandingPage`.
**Files.** `src/features/landing/LandingPage.tsx`.

---

#### P3-2 · Dead asset `src/assets/hero.png`
**Description.** Present but imported nowhere; ships confusion, not bytes (tree-shaken) — but should be removed or used.
**Evidence.** `grep hero.png src` → no import. **Severity.** Low.
**Recommended solution.** Delete or repurpose as a real hero screenshot (ties to P1-5).
**Files.** `src/assets/hero.png`.

---

#### P3-3 · `keywords` meta tag is obsolete
**Description.** `index.html:14` ships a long `meta name="keywords"`. Ignored by Google; occasionally used by competitors for intel.
**Evidence.** `index.html:14`. **Severity.** Low. **SEO impact.** Neutral/none.
**Recommended solution.** Optional removal; no ranking effect either way.
**Files.** `index.html`.

---

#### P3-4 · `Organization` schema has empty `sameAs` (no social/brand profiles)
**Description.** `index.html:118` `"sameAs": []`. Brand entity has no linked profiles (LinkedIn, X, Facebook, Crunchbase), weakening entity/knowledge-graph signals.
**Evidence.** `index.html:104-119`. **Severity.** Low.
**SEO impact.** Misses entity-consolidation signal used by Google & AI engines.
**Recommended solution.** Populate `sameAs` with real, active brand profiles; add `ContactPoint` phone/email if public.
**Files.** `index.html`.

---

#### P3-5 · No `WebSite` schema / Sitelinks search box; no `BreadcrumbList` on the homepage
**Description.** Only `SoftwareApplication` + `Organization` sitewide. A `WebSite` entity (and optional `SearchAction`) helps brand SERP features.
**Evidence.** `index.html` schema blocks. **Severity.** Low.
**Recommended solution.** Add a `WebSite` JSON-LD with `name`/`url` (and `potentialAction` only if site search exists).
**Files.** `index.html`.

---

#### P3-6 · Country pages: consider `og:locale`/geo meta (hreflang correctly omitted)
**Description.** Geo pages are correctly **not** using hreflang (genuinely different content, not translations — well reasoned in `geoPages.ts` comments). Minor opportunity: distinct `og:locale`/brief geo cues could sharpen regional signals.
**Evidence.** `geoPages.ts` header comment. **Severity.** Low. **SEO impact.** Marginal.
**Recommended solution.** Optional; keep hreflang off. Ensure each country page's local currency/terms remain in copy (already done).
**Files.** `src/features/landing/config/geoPages.ts`.

---

#### P3-7 · Lighthouse CI is weak: homepage-only, 1 run, low thresholds
**Description.** `.lighthouserc.json` tests only `/`, `numberOfRuns: 1`, and thresholds are lenient (`perf ≥ 0.7`, others ≥ 0.8) and set to `warn` (non-blocking).
**Evidence.** `.lighthouserc.json`. **Severity.** Low.
**SEO impact.** Regressions on templates other than home (articles, verticals) go uncaught.
**Recommended solution.** Add representative URLs (a vertical page, a calculator, an article), raise `numberOfRuns` to 3, tighten thresholds over time, and make them `error` for the pages that matter.
**Files.** `.lighthouserc.json`, CI workflow.

---

## 4. Impact map against the 7 objectives

| Objective | Biggest levers (by finding) |
|---|---|
| 1. Organic search visibility | P1-2 (home FAQ schema), P2-2 (author E-E-A-T), P2-4/P2-5 (schema hygiene, lastmod), P3-4/P3-5 (entity signals), P2-1 (soft 404s) |
| 2. AI-search visibility | P1-2 & P1-1 (quotable, substantiated Q&A + reviews), P2-2 (attributable authors), P1-5 (real proof), llms.txt already strong |
| 3. Qualified traffic | P1-5 (image search + share CTR), P2-6 (social previews), P2-2, content depth already strong |
| 4. Free registrations | P1-4 (real CTAs), P1-5 (product proof), P1-3 (usable forms), P1-6 (measure & optimise) |
| 5. Demo bookings | P2-8 (self-scheduling), P1-3 (form a11y), P1-4 (CTA affordance), P1-6 (demo-goal tracking) |
| 6. Paid conversion | P1-1/P2-3 (credible proof), P1-5 (screenshots/video), P1-6 (funnel visibility) |
| 7. Credibility & UX | P1-1, P1-3, P1-5, P2-2, P2-3, P2-7, P2-8 |

---

## 5. Implementation roadmap

> Principle: the SEO *foundation* is done. Sequence by conversion/credibility ROI, not by rebuilding what works. Nothing here requires DB schema, auth, billing, or RLS changes. Note the deploy quirk: production ships via the Vercel CLI build (`build:production` runs the prerender), not git push.

### Sprint 1 (Week 1) — "Credibility & funnel correctness" (highest ROI, low effort)
1. **P1-3** Fix form label association + `aria` wiring (contact/demo). *(a11y + conversion, small)*
2. **P1-4** Convert primary CTAs to real `<Link>`/`<a>` (shared `CtaLink`). *(conversion, small–medium)*
3. **P1-1** Resolve the 4.6/5 claim — substantiate + schema, or soften copy. *(credibility, small)*
4. **P1-2** Add homepage `FAQPage` schema. *(SEO/AI, small)*
5. **P1-6** Verify Plausible SPA pageviews; define funnel goals incl. demo + signup events. *(measurement, medium)*

### Sprint 2 (Weeks 2–3) — "Proof & trust"
6. **P1-5** Add real product screenshots (compressed, dimensioned, alt) across home/features/demo; wire `SoftwareApplication.screenshot`; remove/replace dead `hero.png`. *(credibility, medium)*
7. **P2-3** Rework testimonials to verifiable + `Review` schema. *(credibility)*
8. **P2-2** Introduce named expert authors + author schema/bylines. *(E-E-A-T)*
9. **P2-8** Add demo self-scheduling / structured demo fields. *(demo conversion)*

### Sprint 3 (Week 4) — "SEO hygiene & robustness"
10. **P2-1** Real 404 (correct status + branded page).
11. **P2-5** Per-URL sitemap `lastmod` from real dates.
12. **P2-4** De-duplicate `SoftwareApplication` schema; keep `Organization` sitewide (+ P3-5 `WebSite`).
13. **P2-6** Per-template OG images + `twitter:site`.
14. **P2-7** Skip link + `main` landmark audit.
15. **P2-9** Marketing-bundle error monitoring + fail-the-build on prerender miss.

### Sprint 4 (ongoing) — "Polish & measurement"
16. **P3-1…P3-7** cleanups: remove inner `CurrencyProvider`, drop dead asset, populate `sameAs`, optional `keywords` removal, strengthen Lighthouse CI (more URLs, 3 runs, tighter thresholds).
17. **Verification loop:** after each sprint, re-check GSC Coverage + Core Web Vitals (field), Plausible funnel, and run Lighthouse on home + a vertical + an article. Validate all JSON-LD in the Rich Results Test.

### Suggested measurement baseline to capture *before* Sprint 1
- GSC: impressions/clicks/avg position by page template; Coverage + Sitemap status; Core Web Vitals (field).
- Plausible: unique visitors, top entry pages, `CTA Click` and `Contact Form Submitted` counts, and (once wired) signup-start/complete.
- Lighthouse: home, one vertical, one article (perf/a11y/best-practices/SEO).

---

*Prepared from a full read of the codebase and live verification of public URLs on 24 Dec 2026. Items under "What could not be verified" require GSC/analytics/headless-browser access to close.*
