# Performance Refactor Scope — Marketing vs App Bundle Split

Status: **proposed, not started** · Owner: TBD · Created 2026-12-05

## 1. Problem

Live Lighthouse (mobile, throttled) on `https://www.agrimanagerx.com/`:

| Metric | Value | Target |
|---|---|---|
| Performance | **41** | ≥ 80 |
| LCP | **8.0 s** | < 2.5 s |
| TBT | **5,380 ms** | < 300 ms |
| CLS | 0 | < 0.1 ✅ |
| FCP | 2.0 s | < 1.8 s |
| SEO | 100 ✅ | — |

Content (FCP) paints reasonably because pages are prerendered — but the page is
unusable-feeling on mid-range mobile because the main thread is blocked ~5s.

## 2. Root cause (confirmed in code)

The marketing site and the authenticated app share **one JS entry and one React
tree**. Every page — including prerendered marketing pages — boots the full app:

- `src/main.tsx` → `App` → `AppRoutes` (one `BrowserRouter` with every route).
- `App.tsx` mounts `useAuthStore` and calls `initialize()` on mount, on **every**
  route. `src/stores/auth-store.ts` statically imports `@supabase/supabase-js`
  (~155 KB), Dexie (`core/database/db`), and the sync layer (`sync/table-config`).
- `App.tsx` also imports `subscription-checker` and `recurring-poster` (more
  Supabase/Dexie).
- `ProtectedRoute`/`GuestRoute` read the auth store too.

Net: visiting `/poultry-farm-management-software` downloads and executes Supabase,
Dexie, the sync engine, React Query, and the app's service modules — none of which
that page needs. Already-shipped wins (prerender, Sentry made dynamic) don't touch
this; the hydration payload is the problem.

> **Step 0 (do first):** run `npm run build:analyze` and record what actually
> loads on `/` — especially the contents of the 475 KB `vendor-misc` chunk and
> whether `vendor-supabase` / `vendor-db` are in the marketing route graph. This
> confirms the savings estimate before any code changes.

## 3. Options considered

### Option A — Split into two entries: marketing bundle + app bundle ✅ recommended
A dedicated marketing entry/React tree with only what public pages need (router +
page components + `CurrencyProvider` + analytics). No auth store, no Dexie, no sync,
no React Query at load. Supabase is dynamically imported **only when a marketing
form is submitted**. The app keeps its current full entry.

- **Pros:** correct architectural fix; stays in React (no framework migration);
  the prerender already separates marketing HTML (`dist/<route>/index.html`) from
  the app shell (`dist/app.html`), so the wiring maps cleanly; Vite shares vendor
  chunks across entries, so React isn't duplicated.
- **Cons:** real refactor (new entry, split router/providers, build + prerender
  wiring); must re-home the `/` "already logged in → dashboard" redirect.
- **Expected:** removes Supabase/Dexie/sync/Query from the marketing critical path
  → large TBT/LCP drop. This is where ~Perf 41→80+ comes from.

### Option B — Islands / static-first (e.g., Astro, or hand-rolled island hydration)
Ship prerendered HTML with near-zero JS; hydrate only interactive islands (nav menu,
currency selector, calculators, FAQ).

- **Pros:** best-case performance (static pages ship ~0 JS).
- **Cons:** React 19 has no built-in islands; Astro is a large migration; hand-rolled
  island hydration is complex and easy to get wrong. **High effort/risk — rejected
  for now**, revisit only if Option A under-delivers.

### Option C — In-place deferral (keep single entry, lazy-load heavy deps)
Defer `auth-store` / Supabase / core services so they don't load on marketing routes.

- **Pros:** smaller change.
- **Cons:** `App.tsx` always mounts and calls `initialize()`, and guards read the
  store, so the heavy graph is hard to fully exclude without restructuring — you end
  up doing most of Option A anyway, for a partial win. **Rejected** as the primary,
  but some of its techniques (dynamic Supabase import on form submit) are reused in A.

## 4. Recommended design (Option A)

### 4.1 Marketing entry
- New `src/main-marketing.tsx` → mounts a `MarketingApp`:
  - `BrowserRouter` with **only** the public routes (landing, features, pricing,
    about, contact, demo, partners/apply, the 10 vertical pages, 6 country pages,
    calculators + hub, `/blog` + categories + articles, privacy, terms). Reuse the
    existing route-config arrays (`SEO_PAGES`, `GEO_PAGES`, `CALCULATORS`, blog
    `ARTICLES`) so there's no duplication.
  - `CurrencyProvider`, analytics, `WhatsAppButton`, SW registration.
  - **No** `QueryClientProvider`, **no** auth store, **no** Dexie/sync.
- Auth entry points (`/auth/*`) and all app routes stay in the app bundle.

### 4.2 The `/` logged-in redirect
Today `GuestRoute` redirects authenticated users from `/` to `/dashboard`. Options,
pick one:
- **(a) Lightweight check (recommended):** read the Supabase session key from
  `localStorage` directly (string presence check, no SDK import) and redirect to
  `/dashboard` if present. Keeps behaviour, zero bundle cost.
- **(b) Drop the auto-redirect** on marketing `/`; logged-in users use the nav
  "Sign In"/"Dashboard" link. Simplest, minor UX change.

### 4.3 Supabase-backed marketing forms
`ContactSection`, `DemoPage`, and `PartnerApplyPage` submit to Supabase. Change these
to **dynamically `import('core/config/supabase')` inside the submit handler**, so the
SDK loads on interaction, never at page load.

### 4.4 Build + prerender wiring
- Two HTML inputs in Vite: `index.html` → `src/main-marketing.tsx`;
  new `app.html` → `src/main-app.tsx` (current `main.tsx` content, renamed).
  Configure `build.rollupOptions.input = { index: 'index.html', app: 'app.html' }`.
- `scripts/prerender.mjs`: the SPA shell it splices marketing markup into is the
  built **marketing** `index.html` (now referencing the marketing entry). `app.html`
  already exists as the app shell and will reference the app entry — update the
  prerender so it copies the built `app.html` (with the app entry script) rather than
  cloning `index.html`.
- `src/prerender/entry-server.tsx` renders content only → unaffected.
- Confirm `vercel.json` rewrite (`/(.*) → /app.html`) still sends unmatched
  (app/auth) routes to the app shell; marketing routes resolve to their physical
  prerendered files first (unchanged).

### 4.5 Service worker / PWA
- `vite-plugin-pwa` `injectManifest` globs must still precache both entries' chunks.
- Keep SW registration in the marketing entry (offline + caching benefit the
  marketing PWA too). Verify SW scope `/` still controls both shells.

## 5. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Logged-in users no longer bounced off `/` | Implement 4.2(a) localStorage check, or accept 4.2(b) |
| A shared component imported by marketing pulls a store transitively | Audit imports of every marketing component; the landing/calculator/blog trees already avoid stores — keep it that way (add an ESLint boundary rule if useful) |
| Marketing form submit breaks (Supabase now dynamic) | Manual QA each form end-to-end; keep the submit async/await on the dynamic import |
| PWA offline/caching regressions | Test install + offline on a marketing page and an app page |
| Two entries duplicate vendor code | Vite/Rollup shares common chunks across inputs — verify with `build:analyze` |
| App behaviour/auth regressions | App entry is unchanged in logic; only moved to `app.html` |

## 6. Verification plan

1. `npm run build:analyze` before (baseline) and after (confirm Supabase/Dexie/sync
   are gone from the marketing graph).
2. Lighthouse (mobile) on a preview deploy for: `/`, a vertical page, an article, a
   calculator. Target Perf ≥ 80, TBT < 300 ms, LCP < 2.5 s.
3. `npm run typecheck`, `npm run test`, `npm run lint` — all green.
4. Manual QA — **marketing:** nav dropdown + mobile menu, currency selector, every
   calculator computes, FAQ toggles, contact/demo/partner-apply form submits land in
   Supabase/admin, CTA navigation, `/` redirect for a logged-in session.
   **App:** sign in, dashboard loads, offline entry + sync still work.
5. Deploy to production; re-run live Lighthouse; confirm no functional regressions.

## 7. Effort & phasing

Roughly **1–2 focused days**, best done as its own PR:

1. Step 0 bundle analysis (0.5–1 h).
2. Extract `MarketingApp` + marketing router from existing route config (½ day).
3. Split entries + build/prerender wiring (½ day).
4. Dynamic-import Supabase in the 3 forms + `/` redirect (1–2 h).
5. Verification + QA + Lighthouse (½ day).

## 8. Rollback

Isolated on a feature branch. If regressions appear, revert the PR — the split is
additive (new `main-marketing.tsx`, renamed app entry, build config); nothing in the
app's runtime logic changes, so reverting restores the single-entry behaviour exactly.

## 9.5 Step 0 findings (bundle analysis, 2026-12-05)

Measured from the built `dist/index.html` (homepage) modulepreload + entry graph:

**The homepage eagerly loads 2,262 KB of JS across 20 chunks** — essentially the
whole application. Top chunks:

| Chunk | Size | Needed by marketing? |
|---|---|---|
| vendor-export (jsPDF/JSZip/papaparse) | 533 KB | ❌ |
| vendor-misc | 475 KB | partial |
| vendor-charts (Recharts/d3) | 428 KB | ❌ |
| vendor-react | 273 KB | ✅ |
| index (app entry) | 196 KB | replaced by marketing entry |
| vendor-supabase | 155 KB | ❌ (only on form submit) |
| vendor-db (Dexie) | 93 KB | ❌ |
| vendor-query | 41 KB | ❌ |
| vendor-icons | 30 KB | ✅ |
| auth-store / sync-engine / db / supabase / ui-store | ~25 KB | ❌ |

**Key observations**
- The chart/export importers are all **lazy app routes** (`reports`, `invoicing`,
  `decision-support`, `payroll`, `machinery`, etc.) and core export services — none
  execute on the homepage. So ~961 KB (charts + export) is **downloaded-but-unused**
  on marketing pages. This is the bulk of Lighthouse's "reduce unused JavaScript".
- What marketing genuinely needs: `vendor-react` + `vendor-icons` + router + the
  page chunk + `currencies` + a small entry ≈ **~350–400 KB**. Everything else
  (export, charts, Supabase, Dexie, sync, Query, most of vendor-misc) is removable
  from the marketing path.
- **Projected:** the split cuts marketing eager JS from ~2,262 KB to ~350–400 KB
  (≈ **‑80%**), which should move TBT from 5.4 s toward the < 300 ms target.

**Bonus finding (separate from the split):** charts + export are preloaded on *every*
entry graph, not just marketing — worth confirming the app's own first load isn't
also shipping them eagerly, and lazy-loading the export/chart core services behind
their routes. Track as a follow-up; the marketing split already removes them from the
marketing side.

## 9. Out of scope (separate follow-ups)
- The 3 minor a11y issues (contrast, heading order, accessible name).
- Font-loading optimisation (not currently a flagged opportunity).
- Any islands/SSR-framework migration (Option B) — only if A under-delivers.
