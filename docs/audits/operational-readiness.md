# Operational Readiness Audit

**Audit areas:** J (observability), N (CI/CD — operational angle), plus cross-references to G (deployment) in system-architecture.md
**Method:** Code/config inspection, live `npx supabase functions list`, `git log`/`git tag`. No production writes.

---

## 1. Error Tracking (Sentry) — VERIFIED code, High-priority operational gap

`@sentry/react@^10.45.0` is a real dependency and is **properly wired in code, not dead code**:
- `src/app/mount.tsx:13-29` — `Sentry.init()` with `browserTracingIntegration`, 10% prod trace sampling, `replaysOnErrorSampleRate: 1.0`, and a `beforeSend` hook that strips the `Authorization` header before any event is sent (good PII hygiene, already built-in).
- `src/shared/components/ErrorBoundary.tsx:49-53` — `Sentry.captureException` fires when a React error boundary trips.
- **But:** `mount.tsx:14` only initializes `if (env.sentryDsn)`, and the code's own comment states: *"Loaded on demand, only when a DSN is set (production has none today)."* `.env.production` confirms the `VITE_SENTRY_DSN` key is present but its **value is empty**.
- `.github/workflows/deploy-prod.yml:54` does pass `VITE_SENTRY_DSN: ${{ secrets.SENTRY_DSN }}` at build time — but per system-architecture.md §6, this pipeline has not actually executed a production deploy in 8+ months (all real deploys went via direct `vercel --prod` CLI). Whether a real `SENTRY_DSN` exists anywhere live (a GitHub secret or a Vercel project env var) is **unconfirmed from the repository**.

**Net effect: error-tracking code is production-grade and ready to go, but is very likely a complete no-op in the live app right now.** This is the single most actionable finding in this document — plausibly a short fix (create a Sentry project if one doesn't exist, set the DSN as a real Vercel environment variable, redeploy) rather than a development effort.

**Suggested fix:** confirm whether a Sentry project/DSN already exists; if so, set it directly as a Vercel environment variable (not just a GitHub secret feeding an unused pipeline) and redeploy. Owner: DevOps/backend. No code change required if a DSN already exists.

## 2. Centralized Logging — VERIFIED gap, acceptable at current scale

No log-aggregation dependency exists in `package.json` (checked for winston/pino/Datadog/Logtail-style packages — none). Edge Function logs exist only inside Supabase's own function-invocation log viewer, not pulled into any external sink. Normal for an app this size — stated plainly rather than implying more exists.

## 3. Uptime / Health Checks — VERIFIED gap

No `/api/health` or infrastructure health-check endpoint exists. The only route containing "health" in the app is the livestock health-records *feature* (`/health`, `/health/protocols`, `/health/withdrawal`) — unrelated to infrastructure monitoring. The only uptime signal anywhere is the post-deploy smoke test in `deploy-prod.yml` (`curl` the homepage, expects HTTP 200) — which runs **once, at deploy time**, via a pipeline that per system-architecture.md §6 hasn't actually fired in 8+ months. There is no continuous external uptime monitor (grepped for UptimeRobot/Better Stack/Pingdom/StatusPage — zero matches anywhere in the repo).

**Suggested fix:** add a lightweight external uptime monitor (even a free-tier one) hitting the production homepage and ideally one authenticated-flow proxy (e.g. a public API route) on a 1-5 minute interval. Owner: DevOps. No code dependency.

## 4. Alerting — VERIFIED gap

Nothing pages or notifies a human when something breaks in production. The only operational signal that exists is the custom `sync_health` table plus the manual `/admin/users` "Sync Health" admin page (built earlier this session) — an admin has to actively open that page to notice a problem. No automated Slack/email/PagerDuty-style alert exists for: sync failures, Edge Function errors, payment-verification failures, or the app being fully down. This was directly experienced during this session's own work (the Ampaire Egidius phantom-org issue and the migration-052 quantity-limit regression were both found only by manually querying `sync_health`, not by any alert firing).

**Suggested fix:** at minimum, a scheduled job (or extend the existing `alert-check`/cron infrastructure) that emails the admin when any `sync_health` row's `problem_count > 0`, rather than requiring a manual check. Owner: backend. Low effort given the cron infrastructure already exists (see §6).

## 5. Correlation / Request IDs — VERIFIED gap

No `correlationId`/`requestId`/`x-request-id`/`traceId` pattern anywhere in `src/` or `supabase/functions/`. Tracing a single user's action across client → Edge Function → Postgres logs today requires manually cross-referencing timestamps and email addresses — exactly the slow, ad-hoc method used throughout this session's own debugging work.

**Suggested fix:** generate a request id client-side per sync cycle / per Edge Function call and pass it through as a header, logged on both ends. Medium effort, worth doing before the user base grows large enough that manual cross-referencing becomes impractical.

## 6. CI/CD Reality Check — VERIFIED, High-priority structural gap

(Full detail in system-architecture.md §6; operational implications summarized here.)

- `ci.yml` runs lint → typecheck → test → `build:staging` on every push/PR to `main`/`develop`. **Lint has no `--max-warnings` ceiling** — 361 warnings currently exist and the lint step still exits 0, meaning warning growth is currently unbounded by CI (see test-results.md for the exact count and categories).
- `deploy-prod.yml` (tag-triggered) has not fired in **8+ months** (last tag `v0.8.7`, 208 commits since). Every real production deploy this session — including every security- and billing-critical fix — went via direct `vercel --prod` / `npx supabase functions deploy` / `db query --yes` CLI calls, which do not run lint, typecheck, the test suite, or the smoke test first.
- **Practical consequence:** there is currently no enforced gate between "code is written" and "code is live in production." The CI pipeline that exists on paper provides no actual protection today.
- `alert-check` and `weekly-report` Edge Functions exist in source and are referenced by an active `pg_cron` schedule (`20240101000041_cron_jobs.sql`), but **are not deployed** (`npx supabase functions list` confirms only 5 of 7 functions are live). The cron schedule is therefore either invoking nothing or erroring silently — **NOT TESTED**, recommend checking `pg_cron` job-run history.

**Suggested fix:** going forward, either (a) start using the tag-triggered pipeline for real deploys so its gates actually apply, or (b) if direct CLI deploys remain the real workflow, add a pre-deploy local checklist/script that runs the same lint/typecheck/test sequence before any `vercel --prod`/`supabase functions deploy` call. Either is acceptable; the current state (a pipeline that exists but is bypassed) is the actual risk. Owner: DevOps + whoever performs deploys. No code dependency, process/discipline change.

## 7. Single Points of Failure — cross-reference

See system-architecture.md §8 for the full list (single Supabase project, single Vercel deployment, no staging environment, single email/payment provider each). Not repeated here to avoid duplication.

## Summary Table

| # | Area | Finding | Severity | Status |
|---|---|---|---|---|
| 1 | Error tracking | Sentry wired in code, almost certainly inert in production (no live DSN confirmed) | **High** | VERIFIED code / SUSPECTED prod state |
| 2 | Logging | No centralized log aggregation | Low (acceptable at this scale) | VERIFIED gap |
| 3 | Uptime monitoring | No continuous external monitor; only a one-time deploy-time smoke test via an unused pipeline | Medium | VERIFIED gap |
| 4 | Alerting | No automated human notification for any failure class | **High** | VERIFIED gap |
| 5 | Correlation IDs | None exist | Medium | VERIFIED gap |
| 6 | CI/CD enforcement | Deploy pipeline unused for 8+ months; no real gate on production changes; 2 cron-scheduled functions not deployed | **High** | VERIFIED |

**Net assessment:** the application's actual runtime behavior (sync resilience, offline handling) is solid, but the surrounding operational scaffolding — knowing when something breaks, and ensuring changes are vetted before they reach production — is substantially incomplete. This is a people/process gap as much as a code gap.
