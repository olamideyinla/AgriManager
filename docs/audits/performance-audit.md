# Performance Audit

**Audit area:** H (performance)
**Method:** Real production build (`npm run build`), live read-only `pg_policies`/`pg_indexes` queries, static code review. No load testing performed against production or any synthetic environment (none exists — see system-architecture.md §5).

---

## 1. Bundle Size — VERIFIED, Low severity

`npm run build` (production build, this run):
- 328 JS chunks generated, **zero** exceed the configured 600KB-raw warning threshold (`vite.config.ts:156`, `chunkSizeWarningLimit: 600`).
- Largest chunks (raw/gzip): `jspdf.plugin.autotable` 429.6KB/138.8KB, `CategoricalChart` 297.9KB/91.2KB, `html2canvas` 199.6KB/46.8KB — all PDF/chart export libraries, lazy-loaded only on pages that use them.
- Main app entry (`dist/assets/app-*.js`): 111.8KB raw / 32.2KB gzip. Marketing entry: 8.2KB + 12.4KB raw / ~7KB gzip combined.
- Total `dist/`: 24MB, but this includes hidden sourcemaps (`sourcemap: 'hidden'` in prod config) which never ship to the browser — real network payload is the gzip figures above.

**Conclusion:** bundle size is healthy. No action needed.

## 2. Code-Splitting — VERIFIED, no issue

`vite.config.ts` deliberately uses rollup's automatic per-entry/per-dynamic-import splitting (not manual vendor chunks) so app-only vendors (Supabase/Dexie/recharts/jsPDF/React Query) never leak into the prerendered marketing bundle (documented in-line, `vite.config.ts:172-180`). Two separate HTML entries (`index.html` marketing, `app.html` app) with `modulePreload: false` reinforce this split.

## 3. Route-Level Lazy Loading — VERIFIED, no issue

`src/routes/index.tsx` defines **131** `lazy(() => import(...))` route components. Every admin/partner/feature page checked is lazy-loaded; nothing resembling "all pages eagerly bundled" was found.

## 4. RLS Policy Performance — SUSPECTED, Medium severity (mitigated, not load-tested)

`public.user_can_access_enterprise(p_enterprise_id)` is used as the `USING`/`WITH CHECK` qual on ~10 high-volume "daily records" tables (`broiler_daily_records`, `cattle_daily_records`, `crop_activity_records`, `custom_animal_daily_records`, etc.) and performs a 3-table join (`enterprise_instances → infrastructures → farm_locations`) plus an `app_users` join and array-containment checks. It is marked `STABLE`, not `IMMUTABLE`, and is called once per row by Postgres — the textbook Supabase RLS performance anti-pattern (a function call in `qual` isn't automatically cached/hoisted across rows).

**Mitigating factor (VERIFIED):** every FK in that join chain has a supporting btree index (`idx_ent_infra`, `idx_infra_location`, `idx_farm_locations_org`, `app_users_pkey`, `idx_app_users_org`) — so each per-row evaluation is an indexed lookup, not a sequential scan. Cost is real but bounded.

**NOT TESTED:** no staging environment or load-testing tool was available this session, so actual query latency at scale (e.g. a report spanning thousands of daily records) was not measured.

**Suggested fix (if/when a slow report is reported):** `EXPLAIN ANALYZE` the real query; consider Supabase's documented `(select ...)`-wrapping optimization for this function if row counts grow substantially. Not urgent at current data volumes. Cross-reference: database-audit.md §7 (missing FK indexes elsewhere).

## 5. Client-Side Full-Table Reads — SUSPECTED, Low-Medium severity

Several report generators and hooks (`report-generators/{batch-completion,farm-pnl,cross-enterprise,mortality-analysis,labor-cost}.ts`, `checklist-generator.ts`, `alert-engine.ts`, `use-health.ts`) call `db.infrastructures.toArray()` / `db.enterpriseInstances.toArray()` — unfiltered, whole-local-table reads from IndexedDB, filtering in memory afterward.

**Mitigating context:** because the sync engine only ever pulls the signed-in user's own org data (RLS-gated), this is "all of my org's infrastructures," not a cross-tenant scan — fine at the free/pro tier limits (1-3 locations, 3-10 enterprises) audited elsewhere in this session.

**Real risk is narrow:** an unlimited ("x" tier) org with unusually many infrastructures/enterprises would make every report generation linear-scan its entire infrastructure/enterprise set client-side with no pagination. No evidence any such org currently exists. Flagging as a **scaling watch-item**, not a current defect.

## 6. Admin User List — SUSPECTED, Low severity

`stats.unsynced` and the full `admin_list_registered_users()` result set render with no pagination/virtualization (confirmed this session when querying it directly — low dozens of rows currently). Fine today; will need pagination once registered-user count reaches the high hundreds.

## Summary Table

| # | Finding | Severity | Status |
|---|---|---|---|
| 1 | Bundle size | Healthy, no action needed | — | VERIFIED |
| 2 | Code-splitting | Correctly implemented | — | VERIFIED |
| 3 | Route-level lazy loading | Correctly implemented (131 lazy routes) | — | VERIFIED |
| 4 | RLS function per-row cost on daily-record tables | Medium | SUSPECTED (mitigated by indexes) |
| 5 | Client-side unfiltered full-table reads in report generators | Low-Medium (scaling watch-item) | SUSPECTED |
| 6 | Admin user list has no pagination | Low (scaling watch-item) | SUSPECTED |

**Net assessment:** performance is in good shape at current scale — properly code-split, indexed where it matters, no oversized bundles. The identified items are all **scale-dependent watch-items**, not active production problems, and none were verified against real load because no load-testing was performed (consistent with the audit's safety constraints and the absence of a staging environment).
