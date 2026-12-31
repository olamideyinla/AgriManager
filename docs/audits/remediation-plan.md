# Remediation Plan

This plan consolidates every finding across system-architecture.md, backend-audit.md, database-audit.md, security-audit.md, performance-audit.md, operational-readiness.md, disaster-recovery.md, and test-results.md into a single prioritized action list.

**Status as of Dec 30 2026**: items 1-7 and 4 (worker-auth) below are fixed, verified, and deployed to production. Item 8 (Sentry) is deferred — needs a real Sentry account, which requires the user. Items 9-11 and the Medium/Low tiers remain open. Each fix was implemented on `main` directly (no long-lived branch per-item after the initial Critical-fixes branch), verified against production via rolled-back transactions / live reproduction before and after, and deployed.

---

## Critical — fix before continuing normal operation

| # | Finding | Source | Suggested fix | Status |
|---|---|---|---|---|
| 1 | Anonymous enumeration of `team_invites` (PII + live invite codes) | security-audit.md C1, database-audit.md §3 | Dropped both anon SELECT policies (migration 055) — confirmed no legitimate flow relied on them | ✅ Fixed, verified, deployed |
| 2 | `partners_update_own` RLS allows self-promotion to `'super'` partner | security-audit.md C2 | Added `with_check` locking every admin-governed column to its current value (migration 055) | ✅ Fixed, verified, deployed |
| 3 | `partner_payouts_insert_own` allows fabricating `'paid'` payouts | security-audit.md C3 | INSERT `with_check` now requires `status='requested'` (migration 055) | ✅ Fixed, verified, deployed |
| 3a | `npm run typecheck` was `tsc --noEmit` against the root `tsconfig.json` (`files: []`, only `references`) — without `--build`, tsc never follows references, so it checked **zero files**, this project's entire life. Every "typecheck passed" claim (CI, pre-deploy-check, every prior item in this plan) was a no-op. The real check (`tsc --build`) surfaced 175 genuine errors across 84 files, several of them live bugs: `useAuthStore(s => s.userId)` (field never existed) zeroed out Dashboard/Financials monthly summaries, the Supervisor daily/weekly widgets, and `completedBy` attribution on every worker task completion; PartnerEarningsPage crashed on an undefined `rows` reference; alert-engine's broiler weight/near-market and all "batch nearing end" alerts threw on every call (`.getTime()` on a string) and never fired, uncovered by any test; SaveButton's `isLoading` prop was passed as `isSaving` in 4 forms (no loading/disabled state, open to double-submit); 2 forms called NumberInput with an unsupported `register`/`name` API (uncontrolled, threw on keystroke); OnboardingWizard's post-import buttons ignored `fromOnboarding` and skipped the rest of setup; CreateReceiptPage fetched the linked invoice to prefill a receipt but never used it; CSV-imported opening stock got an invalid `type: 'stockIn'` instead of `'in'` | found while starting item #20 (lint) | Fixed the script (`tsc --build tsconfig.json`) and all 175 errors (real bugs fixed at the root; the rest were Dexie/RHF generic-overload-inference traps and recharts typing gaps, fixed in place). Also deleted 2 dead pre-OTP auth pages and 2 dead duplicate helper functions found along the way | ✅ Fixed, verified (`npm run deploy:check` green), deployed |

## High — fix soon, clear and demonstrated risk

| # | Finding | Source | Suggested fix | Status |
|---|---|---|---|---|
| 4 | `worker-auth` is fully public, unrate-limited | backend-audit.md §1, security-audit.md | Added `worker_auth_throttle` table (migration 056) with short exponential lockout after 5 failures; restricted CORS to the real app origin | ✅ Fixed, verified, deployed |
| 5 | Phantom-org creation root cause (`resolveOwnerProfile` discards pull-failure info) | database-audit.md §9 | `resolveOwnerProfile` now treats a pull failure on appUsers/organizations/farmLocations as inconclusive and returns null instead of seeding | ✅ Fixed, verified (new regression test), deployed |
| 6 | Dependency vulnerabilities: `zod` <4.6.6, `ws` <8.21-8.23 (7 High, 2 Moderate total) | security-audit.md §1 | Bumped zod to 4.6.7, pinned ws to ^8.23.4 via overrides; `npm audit fix` additionally cleared newly-disclosed advisories (react-router, papaparse, uuid, dompurify, es-toolkit, fflate) | ✅ Fixed — `npm audit --omit=dev` now 0 vulnerabilities, deployed |
| 7 | `finCostExceedingRevenue` financial alert can never fire (date/string NaN comparison) | backend-audit.md §4, test-results.md §4 | Fixed comparison to compare 'YYYY-MM-DD' strings consistently; un-skipped the test, added a month-boundary regression test | ✅ Fixed, verified, deployed |
| 8 | Sentry wired in code but very likely inert in production (no confirmed live DSN) | operational-readiness.md §1 | Confirmed via `vercel env ls production`: no `VITE_SENTRY_DSN` exists at all. User chose to skip for now — needs a real Sentry account | ⏸ Deferred by user choice |
| 9 | No automated alerting for any production failure class | operational-readiness.md §4 | New daily `admin-sync-health-alert` cron job emails the admin whenever `sync_health.problem_count > 0`. Along the way found pg_cron/pg_net were never actually installed and the existing two cron jobs' auth mechanism (a custom GUC) was never configured and couldn't be via the available role — switched to Supabase Vault, re-scheduled all 3 jobs, added a service-role-only auth gate to each | ✅ Fixed, verified live (found + emailed about 2 real existing problem accounts), deployed |
| 10 | CI/deploy pipeline unused for 8+ months; no enforced gate on real production changes | operational-readiness.md §6, system-architecture.md §6 | Added `npm run deploy:check` (`scripts/pre-deploy-check.mjs`): lint → typecheck → test → build, meant to be run before any real deploy (frontend or backend — neither existing CI workflow covers backend deploys at all, which is most of how this app actually ships changes). Running it for real caught a genuine bug: vitest's default glob matched the new `e2e/*.spec.ts` Playwright files too, silently breaking `npm test` (including in `ci.yml`) — fixed by excluding `e2e/` in `vitest.config.ts` | ✅ Fixed — script runs clean (lint/typecheck/test/build all green), committed and adopted; a known pre-existing flaky test under full-suite contention was confirmed via 3 isolated reruns, not a new regression |
| 11 | No committed, CI-runnable E2E test suite for any critical user journey | test-results.md §5 | Added `@playwright/test`, a minimal suite covering signup→first-entry and sign-in→sync (both run against production with disposable, auto-cleaned-up test accounts — no staging project exists), wired into `.github/workflows/e2e.yml` on push-to-main + manual dispatch. Payment flow deliberately **not** automated — no real Paystack test-mode key exists anywhere in this project, only live, so testing it would risk a real charge; documented as a known gap in `e2e/README.md` rather than silently skipped | ✅ Fixed (partial scope by design) — both specs verified passing against production (including a real CI run), cleanup verified leaving zero orphaned accounts even on a deliberately-broken run |

## Medium — address on a reasonable timeline

| # | Finding | Source | Suggested fix | Owner | Dependency | Validation plan |
|---|---|---|---|---|---|---|
| 12 | PITR disabled on Supabase (RPO ≈ 24h) | disaster-recovery.md §1 | Supabase's CLI exposes no billing/add-on management at all — confirmed no relevant command exists. Enabling PITR requires the user to do it directly via Project Settings → Add-ons in the Supabase Dashboard, where the real price for their plan/DB size is shown | ⏸ Skipped for now (user decision) |
| 13 | Restore has never been tested | disaster-recovery.md §1 | Provision a throwaway Supabase project, restore a real backup into it, verify data | DevOps | Needs a real (even if temporary) second Supabase project | A successful restore with spot-checked data integrity |
| 14 | Migration history tracking desynced from actual applied schema | disaster-recovery.md §2 | Reconcile via `supabase migration repair` or equivalent; document the "fix forward" pattern as the official rollback runbook | Database | None | `supabase migration list --remote` shows accurate state afterward |
| 15 | `alert-check`/`weekly-report` exist in source, scheduled by cron, but not deployed | system-architecture.md §3, operational-readiness.md §6 | ✅ Fixed — deployed both (alongside item 9's fix); also fixed weekly-report's `APP_URL` fallback, which pointed at the wrong internal domain | Backend | None | `npx supabase functions list` now shows both live, confirmed |
| 16 | Missing indexes on ~20 FK columns used heavily in RLS | database-audit.md §7, performance-audit.md §4 | Re-derived the precise list live (32 columns, more than the original sampled estimate) and added btree indexes on all of them (migration 058) | ✅ Fixed — re-ran the same FK-vs-index diff query after applying, zero missing indexes remain |
| 17 | XSS: email templates have no escaping primitive (systemic gap, not yet exploited cross-user) | security-audit.md §2 | Added `escapeHtml()` in `email-shell.ts`, applied to every interpolated variable in `templates.ts`, `weekly-report`, and `admin-sync-health-alert` (the latter was a genuine cross-user case — one user's data shown in the admin's own inbox) | ✅ Fixed — verified live: sent a real test with `vars.name = '<b>Bob</b> & "friends"'`, fetched the actual delivered HTML back from Resend, confirmed it rendered as literal escaped text, not markup |
| 18 | No uptime monitoring beyond a one-time deploy-time smoke test | operational-readiness.md §3 | Add a lightweight external uptime monitor on a short interval | DevOps | None | Monitor dashboard shows regular successful checks |
| 19 | No correlation/request IDs across client→function→DB | operational-readiness.md §5 | Generate a request id client-side per sync cycle/function call, pass through as a header, log on both ends | Backend/Frontend | None | A single request id appears in both client console and function logs for the same action |
| 20 | Lint has 361 warnings with no enforced ceiling | test-results.md §2 | Fixed ESLint globals for Deno Edge Functions, the service worker, and Node config/test files (base config only declared browser globals, causing false-positive `Deno`/`process` `no-undef` warnings); real warning count dropped 367→296 after that plus the item #3a cleanup. Added `--max-warnings 296` to the `lint` script as a ratchet — fails on any increase | DevOps/Frontend | None | ✅ Fixed — `npm run lint` exits 0 at exactly 296; any new warning now fails CI |
| 21 | Web Locks fallback gap — no cross-tab sync mutex on browsers without `navigator.locks` | database-audit.md §9 | Add a `BroadcastChannel`/`localStorage`-based fallback mutex | Frontend/sync | None | Manual two-tab test on a browser with Web Locks disabled/unavailable |
| 22 | `verify-subscription-payment` has no fetch timeout on the Paystack call | disaster-recovery.md §4 | Added a 10s `AbortController`-based timeout, distinct 504 response | ✅ Fixed — abort pattern verified against a real slow endpoint; deployed function's normal path reconfirmed unchanged (real JWT + fake reference → correct error, ~1.2s) |

## Low — track, fix opportunistically

| # | Finding | Source | Suggested fix |
|---|---|---|---|
| 23 | `organizations` INSERT has no rate limit | database-audit.md §4 | Add a basic rate limit if abuse is ever observed |
| 24 | Duplicate redundant anon SELECT policies on `team_invites` | database-audit.md §3 | Remove the duplicate once the Critical fix (#1) replaces both |
| 25 | Admin authority model is a single hardcoded email | security-audit.md §8 | Move to a `role='admin'` column/table only if/when a second admin is added |
| 26 | Fish-biomass heuristic (`totalFeedKg * 0.25`) may read as a hard fact in the UI | backend-audit.md §4 | Confirm/add an "estimated" label in the UI |
| 27 | `farm-photos` Storage bucket built but unused | security-audit.md §6 | No action needed unless/until a photo-upload feature is built |
| 28 | Admin user list has no pagination | performance-audit.md §6 | Add pagination once registered-user count grows |
| 29 | Client-side unfiltered full-table Dexie reads in report generators | performance-audit.md §5 | Add pagination/windowing if an unlimited-tier org with very large data volume appears |
| 30 | Session-expiry UX shows a plain logout, not a distinct "session expired" message | disaster-recovery.md §4 | Minor UX polish |

---

## Suggested Sequencing

1. **Critical items (1-3)** first — these are live, exploitable, verified-via-reproduction issues. Recommend fixing all three together since they share the same root-cause pattern (admin-only actions implemented as direct client writes instead of server-verified RPCs) and the same validation methodology (rolled-back impersonated transactions, as used throughout this session).
2. **High items (4-11)** next, roughly in the order listed — #5 (phantom-org fix) and #7 (alert bug) are both small, isolated, low-risk fixes with clear validation plans and can move quickly. #8 (Sentry) may be nearly free if a DSN already exists. #10 and #11 are process/effort items that should be scheduled but don't block the others.
3. **Medium items (12-22)** on a normal timeline; #13 (restore test) is the one item here that materially changes the disaster-recovery assessment and is worth prioritizing within this tier.
4. **Low items (23-30)** opportunistically.

**Nothing in this plan has been implemented.** This document is the proposed next phase, pending approval, per the audit's instruction to stop before remediation.
