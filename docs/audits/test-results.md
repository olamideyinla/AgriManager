# Test Results

**Audit area:** M (tests), plus the test-gating portion of N (CI/CD)
**Method:** Actual command execution (`npm run typecheck`, `npm run lint`, `npm test`), results reported exactly as observed — no estimates, no invented numbers.

---

## 1. Typecheck — PASS

`npm run typecheck` (`tsc --noEmit`): clean exit, zero output, **zero errors.**

## 2. Lint — PASS, with unbounded warnings

`npm run lint`: **0 errors, 361 warnings.** Exit code 0 — the lint script has no `--max-warnings` flag, so CI's lint gate passes regardless of warning count; warnings do not currently block merges.

Notable warning categories (not blocking, but real and worth tracking):
- `src/features/settings/team/MemberDetailPage.tsx:103` and `src/shared/components/InstallPrompt.tsx:44` — `react-hooks/set-state-in-effect`: synchronous `setState` inside an effect body, a documented cascading-render risk pattern.
- Multiple `no-undef` warnings on `Deno`/`React`/`process`/`ResponseInit`/`ServiceWorkerGlobalScope` across `supabase/functions/**` and a few `src/` files — indicates the ESLint config's `globals`/env settings don't fully cover the Deno edge-function runtime or some browser/service-worker globals in those files. Cosmetic (doesn't affect runtime behavior), but means lint isn't actually type-aware for those globals where it fires.
- 20+ `@typescript-eslint/no-explicit-any` warnings, concentrated in `auth-store.ts` and several Edge Functions.

**Suggested fix:** add a `--max-warnings` ceiling to the lint CI step (even a generous one, e.g. 400, that ratchets down over time) so warning count can't silently grow unbounded; fix the ESLint globals config for Deno/service-worker files to eliminate the false-positive `no-undef` noise. Owner: whoever owns CI config. Low risk.

## 3. Full Test Suite — 415 passed, 1 skipped, 0 failed (on a clean, uncontended run)

**First attempt** (run concurrently with 6 other audit forks competing for CPU on the same machine): 2 test files failed (`cross-device.integration.test.ts` — "a delete on A propagates to B and does not reappear"; `LayerEntryForm.test.tsx` — "valid submit saves a layer record to db"), both failing with `Error: Test timed out in 5000ms`, plus **11 additional test files never executed at all** (`[vitest-pool]: Failed to start forks worker` / `Timeout waiting for worker to respond` — the test runner's own child-process pool failed to spin up under CPU contention).

This result was **not safe to report as "2 failing tests"** — it was indeterminate, caused by resource contention from unrelated concurrent work, not the product or the tests themselves. Re-ran clean to get a trustworthy number.

**Second attempt**, `npx vitest run --no-file-parallelism` (serial, no contention): **35/35 test files passed, 415/416 individual tests passed, 1 skipped, 0 failed.** Duration 274.6s.

**Conclusion:** the test suite itself is reliable — the first run's failures were environment resource contention, not product or test-logic defects. This does flag a real, if minor, fragility worth noting: the two tests that failed under contention use hard 5000ms wall-clock timeouts around fake-timer/userEvent and IndexedDB-via-fake-server operations, making them non-robust under a loaded machine. A standard isolated CI runner is unlikely to hit this, but **it was not tested there** (no CI run was triggered this session to confirm).

## 4. The One Skipped Test Is a Real, Already-Diagnosed, Unfixed Bug

`src/core/services/__tests__/alert-engine.test.ts:391` — `it.skip('creates alert when expenses/income = 0.90 (SKIPPED: engine date-comparison bug)', ...)`.

This is not housekeeping — it documents a real defect. Root cause confirmed by reading `src/core/services/alert-engine.ts:214`:
```ts
.filter(t => t.date >= from)
```
`t.date` is a string (ISO date); `from` is a `Date` object. Per JS coercion rules this becomes `ToNumber(dateString) >= epochMs`, and `Number("2026-12-30")` is `NaN` — the comparison is **always false**. Every financial transaction is filtered out before the "month-to-date costs approaching revenue" alert (`finCostExceedingRevenue`) evaluates, so **this alert can never fire, under any real data, for any user.** Full detail and suggested fix: backend-audit.md §4.

**Severity: Medium-High** — a silent failure of a financial alert users may believe is protecting them, with no crash and no error surfaced.

## 5. Test Type Inventory — No E2E Suite Exists in This Repository

- 35 files match `**/*.test.ts(x)`, all under `src/` — unit tests plus a few DB-integration tests (`cross-device.integration.test.ts`, `sync-engine.test.ts`, `machinery-integration.test.ts`) that run against a fake in-memory Supabase/Dexie, not real infrastructure.
- **Zero** `*.spec.ts` files, no `e2e/`/`tests/` top-level directory, no `playwright.config.*`, and `@playwright/test` is **not** a dependency anywhere in `package.json`.
- This session's earlier "live Playwright verification" work (password reset, welcome email, sync fixes, the Ampaire Egidius investigation, etc.) was performed ad hoc against production via the Playwright **MCP tool**, driven interactively — that work was real and valuable, but it is **not repeatable, not committed to the repository, and not part of any regression-protection suite.** Everything "tested end-to-end" in this app's development history exists only as one-off manual verification.

**Gap:** there is no committed, CI-runnable end-to-end test for any critical user journey (signup, login, daily entry, payment, sync). A regression in any of these flows would not be caught automatically.

**Suggested fix:** stand up a minimal Playwright test suite (even 3-5 critical-path tests: signup→first entry, sign-in→sync, a payment-verification happy path against Paystack's test mode) committed to the repo and run in CI. This is a meaningful effort, not a quick fix — recommend prioritizing it in the remediation plan given how many real bugs this session's manual E2E-style testing actually caught that unit tests alone would have missed.

## 6. CI Gate Reality Check

`.github/workflows/ci.yml` runs on push to `main`/`develop` and PRs to `main`: `npm ci` → lint → typecheck → test → `build:staging` (uploads the build artifact; does not deploy). All four steps must exit 0 for the CI job to go green — but per §2, lint has no warning ceiling, so 361 warnings still pass.

`build:staging` builds with `STAGING_SUPABASE_URL`/`STAGING_SUPABASE_ANON_KEY` from GitHub Actions secrets. This repository's own `.env.staging` file contains literal placeholder values — whether the GitHub-side secrets are real or also placeholders is **unknown from the repository** (secret values aren't readable). If they're placeholders too, the CI build step only proves the bundle compiles against a fake URL, not that it talks to anything real. **Flag as NOT TESTED / unknown**, owner of GitHub repo secrets should confirm.

Separately, confirmed elsewhere in this audit (system-architecture.md §6): actual production deploys this session went via `vercel --prod` CLI directly, not via a `v*` git tag triggering `deploy-prod.yml` — so whatever this CI pipeline gates, it is not currently gating real production changes.

## Summary Table

| # | Check | Result | Status |
|---|---|---|---|
| 1 | Typecheck | PASS, 0 errors | VERIFIED |
| 2 | Lint | PASS, 0 errors, 361 warnings (no ceiling enforced) | VERIFIED |
| 3 | Full test suite (clean run) | 415/416 passed, 1 skipped, 0 failed | VERIFIED |
| 4 | Test suite under resource contention | 2 files timeout-failed, 11 files didn't run (environment artifact, not product defect) | VERIFIED (diagnosed) |
| 5 | Skipped test = real bug | `finCostExceedingRevenue` alert can never fire (date/string NaN comparison) | VERIFIED |
| 6 | E2E/integration test suite | None exists in-repo; all prior E2E-style verification was ad hoc, uncommitted | VERIFIED gap |
| 7 | CI test gate vs. actual deploy path | Gate exists, not used for real deploys | VERIFIED gap (cross-ref system-architecture.md) |
