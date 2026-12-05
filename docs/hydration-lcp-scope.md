# Hydration / LCP Refactor Scope

Status: **proposed, not started** · Created 2026-12-05 · Follows the bundle-split + async-fonts work

## 1. Problem

Prod Lighthouse (mobile), after the bundle split + async fonts:

| Metric | Value | Target |
|---|---|---|
| Performance | 57 | ≥ 75 |
| **LCP** | **5.2 s** | < 2.5 s |
| TBT | 860 ms | ✅ |
| CLS | 0 | ✅ |
| FCP | 2.0 s | — |
| SEO | 100 | ✅ |

TBT, CLS, SEO are good. **LCP is the only thing holding the score down**, and the
async-fonts change proved LCP is *not* font-bound (removing render-blocking fonts
didn't move it).

## 2. Root cause (confirmed in code)

The marketing pages are prerendered, but the client **does not hydrate** them:

- `src/marketing/mount.tsx` calls `createRoot(root).render(<MarketingApp/>)`.
  `createRoot().render()` **discards the prerendered DOM and client-renders from
  scratch**, instead of adopting it.
- `MarketingApp` lazy-loads every page inside `<Suspense>`, so after the entry
  executes there's a further chunk-load waterfall before the page renders.

Net: the hero `<h1>` (the LCP element, per `lcp-breakdown-insight`) is visible from
the prerendered HTML at FCP (2.0 s), but React tears it down and repaints it only
after the JS + lazy chunk load (~5 s). LCP tracks that repaint.

Hydrating instead (`hydrateRoot`) makes React **adopt** the existing DOM: the H1 is
never torn down, so LCP collapses toward FCP (~2 s).

## 3. Options

### Option A — Hydrate the current route (recommended)
Switch the prerender to hydration-compatible markup and `hydrateRoot` on the client,
with the current route's page component rendered **synchronously** (preloaded, not
lazy) so hydration doesn't fall back to a Suspense spinner.

- **Pros:** real LCP fix (≈2 s); keeps code-splitting for client-side navigations;
  degrades gracefully (a hydration mismatch just falls back to today's client render
  — never worse than now).
- **Cons:** the careful part of the project — must eliminate hydration mismatches
  (Suspense/lazy, providers, dynamic text). Needs disciplined before/after QA.

### Option B — Eager-load the current page only (cheaper partial)
Keep `createRoot().render()` but import the current route's page component eagerly in
the marketing entry (no lazy chunk for it). Removes the chunk-load waterfall, so the
repaint happens sooner — but React still blanks + re-renders, so LCP improves only
partially (maybe 5.2 s → ~3.5 s). Low risk, ~1–2 h. A reasonable stepping stone if we
want a quick partial win before committing to A.

### Option C — Status quo
Bank Perf 57. LCP stays ~5.2 s.

## 4. Recommended design (Option A)

### 4.1 Hydration-compatible prerender
- `src/prerender/entry-server.tsx`: switch `renderToStaticMarkup` → **`renderToString`**
  so the markup carries the hydration structure React expects.
- Render the page through the **same provider/Suspense shape** the client hydrates, so
  DOM + Suspense comment markers align. Simplest alignment: render the current route's
  component **without a Suspense boundary** on both sides (see 4.2), so there are no
  boundary markers to match.

### 4.2 Synchronous current route + preload-then-hydrate
The hydration blocker is `React.lazy` + `<Suspense>`: the client would hydrate the
Suspense *fallback* (spinner) while the server sent the full page → mismatch.

Fix: the **current** route renders synchronously; only *other* routes stay lazy (for
client-side navigation).
- Extract a single source of route→loader mappings (reuse `SEO_PAGES`, `GEO_PAGES`,
  `CALCULATORS`, blog `ARTICLES` + the static pages) so there's no duplication.
- `mount.tsx`: match `location.pathname` → `await import()` that page module →
  `hydrateRoot(root, <MarketingApp initialComponent={Mod.default} />)`.
- `MarketingApp` renders `initialComponent` directly for the current path (no lazy, no
  Suspense) and keeps `lazy()`+`Suspense` for all other routes.

### 4.3 Provider / consistency (verified surfaces)
- **CurrencyProvider** — `LandingPage` and `PricingPage` self-wrap it; the currency
  defaults to USD *synchronously* (geolocation runs in an effect, which is skipped in
  SSR and runs post-hydration on the client), so the first client render matches the
  server. Geolocation then updates currency *after* hydration (fine). ✅ low risk.
- **RedirectIfAuthed** (on `/`) — for logged-out visitors (and crawlers) it renders
  children (`LandingPage`), matching the server. For logged-in users it renders null +
  redirects to `/dashboard`; a one-frame mismatch there is irrelevant (they leave). ✅
- **`LandingFooter` `new Date().getFullYear()`** — build-time vs view-time year can
  differ across New Year → a text mismatch warning. Mitigate: compute the year once at
  build or accept the self-healing text patch. ⚠️ minor.
- Audit any component reading `window`/`localStorage`/`Date.now()` during *render*
  (not in effects) — these are the usual mismatch sources.

## 5. Risk & blast radius
- **Bounded:** a hydration mismatch in React 19 logs a warning and falls back to
  client-rendering that subtree — i.e. today's behaviour. So the worst case is "no LCP
  improvement + console warnings," not a broken page.
- Main effort is driving mismatches to **zero** (warnings = lost benefit).
- Consider a small env/flag escape hatch to switch back to `createRoot().render()` if a
  mismatch is found in the wild.

## 6. Verification plan
1. **Zero hydration warnings** — load `/`, a vertical page, an article, a calculator in
   a real browser with the console open; there must be no "hydration failed / did not
   match" warnings.
2. **Lighthouse (prod/preview), before→after** — LCP < 2.5 s, Perf ≥ 75, CLS still 0,
   TBT unchanged, SEO 100.
3. **Visual QA** — no flash/relayout of the hero on load; fonts still swap cleanly.
4. **Interactivity** — nav dropdown + mobile menu, currency selector, every calculator
   computes, FAQ toggles, contact/demo/partner-apply submit, CTA + client-side nav
   between marketing pages (lazy routes still load), `/` logged-in redirect.
5. `typecheck`, `test` (289), `lint` all green; build + prerender produce the 50-URL
   sitemap; app bundle/app routes unaffected.

## 7. Effort & phasing
~**1 focused day**, own PR:
1. Route→loader registry + `MarketingApp` initialComponent plumbing (½ day).
2. `entry-server` → `renderToString`; align Suspense/providers (¼ day).
3. `mount.tsx` preload-then-hydrate (¼ day).
4. Mismatch hunt + QA + Lighthouse (½ day — the real work).

## 8. Rollback
Revert the PR (isolated to `entry-server.tsx`, `mount.tsx`, `MarketingApp.tsx`, and the
route registry). Nothing in page components or the app bundle changes, so reverting
restores exact current behaviour. Optional runtime flag for instant fallback.

## 9. Out of scope
- App-bundle hydration (app routes aren't prerendered; N/A).
- SW precache scoping; the 3 a11y issues; font self-hosting (revisit only if LCP target
  isn't met after hydration).
