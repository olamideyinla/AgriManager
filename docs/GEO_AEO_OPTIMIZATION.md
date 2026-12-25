# AgriManagerX — GEO / AEO / Entity-Search Optimisation

**Prepared:** 25 December 2026
**Scope:** Generative Engine Optimisation (GEO), Answer Engine Optimisation (AEO), technical SEO, structured data, entity-based search.
**Target systems:** Google Search, Google AI experiences (AI Overviews / AI Mode), Bing, Microsoft Copilot, ChatGPT search, Claude web search, Perplexity.

## Integrity statement (binding constraints honoured)

- **No invented product features.** Every schema property and FAQ answer is grounded in verifiable facts already stated on the pricing/feature pages and existing schema.
- **No fabricated citations or statistics.** No `aggregateRating`/`Review` schema was added — there are no verifiable reviews, and the on-page "4.6/5" badge remains flagged (not encoded as schema).
- **No misleading structured data.** Only schema types that accurately describe the content were used; no `SearchAction` (there is no on-site search), no rich-result-only types we can't back.
- **Schema ≠ guarantees.** Structured data does not guarantee rich results or AI recommendations; it makes content *eligible* and *machine-readable*. Treated as such throughout.
- **Security/privacy preserved.** No change to auth, billing, Supabase policies, or the `noindex` app shell. App routes remain disallowed in robots.

---

## Task-by-task status

| # | Task | Status | What |
|---|---|---|---|
| 1 | Audit clarity of "what AgriManagerX is" | ✅ audited + improved | Was already clear (home H1, `llms.txt`, schema). Tightened the `SoftwareApplication` description to be specific and factual (enterprises, offline-sync, modules). |
| 2 | Improve factual product descriptions | ✅ implemented | Rewrote the `SoftwareApplication` `description`; added a factual `featureList` (8 real modules). |
| 3 | Concise answers to common questions | ✅ implemented | New `/faq` page with answer-first copy; existing per-page FAQs retained. |
| 4 | Comprehensive FAQ resource | ✅ implemented | New `/faq` — 18 Q&As across 6 groups (about, offline/devices, pricing, data/privacy, teams/cooperatives, features/getting-started) with `FAQPage` + `BreadcrumbList` schema. |
| 5 | Semantic HTML structure | ✅ verified (already sound) | `<main>` (LandingLayout/LandingPage), `<nav>`, `<footer>`, `<article>` (articles), breadcrumb `aria-label`s, one H1/page (verified by existing tests). New FAQ page uses `<section aria-labelledby>` + `<h2>`/`<h3>`. |
| 6 | schema.org markup | ✅ implemented | Added **WebSite**; linked **Organization ↔ WebSite ↔ SoftwareApplication** by `@id` (entity graph). Existing **BreadcrumbList**, **FAQPage**, **Article**, **Blog/CollectionPage/ItemList**, **Offer**, **ContactPoint**, **ImageObject** retained. |
| 7 | Comparison / use-case pages | 📝 documented (deferred) | Deferred to avoid fabrication: honest competitor comparisons need real SERP/competitor research; use-case pages (cooperatives, commercial managers) need product-fit confirmation. Specified in `docs/SEO_CONTENT_STRATEGY.md` §7. |
| 8 | Author & organisation transparency | ⚠️ partial + documented | Organization entity strengthened (`@id`, `logo` ImageObject, `sameAs`, contact URL). Articles show a visible byline + dates and `Article` schema with publisher. **Remaining:** real named `Person` authors with bios (needs real people — not fabricated). |
| 9 | Publication/update info on editorial | ✅ verified (already present) | Articles render "By … · Updated {date} · N min read" and emit `datePublished`/`dateModified` in `Article` schema. Sitemap now carries real `lastmod` (prior PR). |
| 10 | Strengthen guide ↔ calculator ↔ product links | ✅ verified + extended | Footer hub links every vertical/country/calculator/category; guides use `callout` → calculator/product; calculators `featureLink` → product; FAQ links to contact/demo. Intact and extended. |
| 11 | Make factual claims verifiable | ✅ implemented + ⚠️ flagged | FAQ answers are checkable against pricing/features; schema reflects only real facts. **Flagged:** the "4.6/5 by current users" hero badge has no verifiable source — substantiate with real reviews or soften the copy (NOT encoded as schema). |
| 12 | AI crawlers not accidentally blocked | ✅ verified + documented | No `Disallow: /`, no per-AI-bot blocks, no blocking `X-Robots-Tag` header; only the `noindex` app shell is excluded. Added a documented intentional policy in `robots.txt`. |
| 13 | Review & recommend intentional crawler settings | ✅ implemented | `robots.txt` now states AI/answer-engine crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-Web, PerplexityBot, Google-Extended, Bingbot, CCBot, Amazonbot …) are intentionally allowed via the shared `User-agent: *` group. |
| 14 | Evaluate `llms.txt` | ✅ implemented + honest framing | `llms.txt` already generated from the route manifest; added `/faq` to it. **Framed honestly: `llms.txt` is NOT an established ranking factor** — it is an optional, low-cost discoverability aid that some AI tools may use; adoption is not guaranteed. |

---

## What was implemented this round (validated)

### 1. Sitewide entity graph — `index.html`
- **Added `WebSite`** entity (`@id #website`, `name`, `url`, `inLanguage`, `publisher` → Organization). No `SearchAction` (no on-site search — would be misleading).
- **Linked entities by `@id`:** `Organization` (`#organization`) is now referenced as `publisher`/`author` by both `WebSite` and `SoftwareApplication`. This is what entity-based search uses to consolidate the brand as one node.
- **`Organization`:** `logo` upgraded to `ImageObject` (with dimensions), `contactPoint.url` → `/contact`, and **`sameAs`** populated with the one verifiable profile (the X/Twitter account linked in the footer). Add more only as real profiles exist.
- **`SoftwareApplication`:** sharper factual `description`, `inLanguage`, and a **`featureList`** of 8 real modules. Offers unchanged (real plan prices).
- Verified: all JSON-LD parses; entity `@id` links resolve; **no** `aggregateRating`/`Review`.

### 2. Comprehensive FAQ resource — `/faq` (new)
- `src/features/landing/FaqPage.tsx`: 18 answer-first Q&As in 6 groups, each answer grounded in real product facts.
- Emits `FAQPage` (18 questions) + `BreadcrumbList`, from the same array as the visible content (can't drift).
- Wired into the router, prerender manifest, `isMarketingPath`, sitemap (80 URLs), `llms.txt`, and footer (the old `/#faq` anchor now points to the dedicated page). Prerendered to `dist/faq/index.html`.

### 3. Intentional crawler policy — `public/robots.txt`
- Documented block clarifying AI/answer-engine crawlers are deliberately allowed; `/faq` added to the allow list. No behavioural block introduced.

### 4. Regression tests — `src/shared/__tests__/structured-data.test.ts`
- Validates the entity graph (types present, `@id` links, non-empty `sameAs`, factual `featureList`, 3 offers), **guards against fabricated ratings** in schema, asserts robots does not blanket-block or per-block AI bots and references the sitemap, and that `/faq` is a served static page in the prerender manifest.

**Verification:** `tsc` clean · eslint 0 errors · **330 tests pass** (+11) · `build:production` succeeds · `/faq` prerenders with 18-question FAQPage + entity graph · sitemap 80 URLs · `llms.txt` includes `/faq`.

---

## Remaining recommendations (documented, not implemented)

These need real-world inputs or product/business decisions — implementing them now would risk fabrication:

1. **Substantiate or soften the "4.6/5" hero claim** (Task 11). Either collect real reviews (then, and only then, add compliant `Review`/`aggregateRating` tied to `#software`) or change the copy to a defensible statement. Do **not** add rating schema without genuine reviews.
2. **Named `Person` authors + bios** (Task 8). Replace the generic "The AgriManagerX Team" byline with 1–2 real subject-matter experts (`Person` with `jobTitle`, bio, optional `sameAs`) and lightweight author pages — strengthens E-E-A-T and AI attribution.
3. **Expand `Organization.sameAs`** with additional *real, active* brand profiles (LinkedIn, Facebook, Crunchbase) as they exist.
4. **Comparison & use-case pages** (Task 7). Build honest "how to choose / best in {country}" and "vs {real competitor}" pages only after local SERP/competitor research; build audience pages (cooperatives, commercial managers) after confirming product fit. See `SEO_CONTENT_STRATEGY.md` §7.
5. **De-duplicate per-page `SoftwareApplication`** (prior audit P2-4): the shell injects it on every page; consider restricting the full offer-bearing block to home/pricing/verticals and keeping only `Organization` + `WebSite` sitewide.
6. **AI-answer formatting across guides** (GEO): add a 40–60 word lead answer to each guide and build the honest "typical benchmark ranges" hub — strong citation surfaces, kept truthful.
7. **Validate outcomes, don't assume them:** track AI citations by spot-checking the target engines over time, and watch GSC for rich-result eligibility. Schema and `llms.txt` create eligibility, not guarantees.

---

*Facts about current pages, schema, links, and structure are verified against the live codebase as of 25 Dec 2026. No search-ranking, AI-recommendation, or rich-result outcome is asserted as guaranteed.*
