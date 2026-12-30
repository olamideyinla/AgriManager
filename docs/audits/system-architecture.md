# System Architecture Inventory

**Audit area:** A (architecture), G (Vercel/deployment), N (CI/CD) — partial
**Method:** Read-only repository/config inspection, `git log`/`git tag`, live `npx supabase functions list`. No production writes.
**Status legend:** VERIFIED (directly confirmed) · SUSPECTED (inferred, not independently confirmed) · NOT TESTED / BLOCKED (would require access/action not taken this phase)

---

## 1. Stack Inventory — VERIFIED

| Layer | Technology | Evidence |
|---|---|---|
| Frontend framework | React 19.2.4, React Router 7.13.1 | `package.json` |
| Build tool | Vite 8.0.0, TypeScript 5.9.3 (strict) | `package.json`, `tsconfig.json` |
| Styling | Tailwind v4 with compat shims | prior session memory, confirmed in repo |
| Client state | Zustand 5.0.12 (global stores) | `package.json`, `src/stores/` |
| Server-state cache | TanStack React Query 5.90.21, 30s staleTime, no retry on 4xx | `src/app/mount.tsx:36-41` |
| Offline storage | Dexie 4.3.0 + dexie-react-hooks (IndexedDB) | `package.json`, `src/core/database/` |
| Backend | Supabase (Postgres + Auth + Edge Functions/Deno), single project `fixcmlmzcwndxscptqff` ("AgOMan") | `supabase/config.toml`, CLI output throughout this session |
| Hosting | Vercel (static SPA + prerendered marketing pages) | `vercel.json`, `.github/workflows/deploy-prod.yml` |
| Email | Resend | `supabase/functions/_shared/resend.ts` |
| Payments | Paystack | `supabase/functions/verify-subscription-payment/`, `SubscriptionPaymentPage.tsx` |
| Analytics | Plausible + optional GA4 | `vite.config.ts`, env files |
| Error tracking | Sentry (`@sentry/react` ^10.45.0) — present in code, status of production activation addressed in operational-readiness.md | `src/app/mount.tsx:13-29` |
| PWA | vite-plugin-pwa, service-worker background sync | `vite.config.ts`, `src/core/sync/sync-engine.ts` |

The application is **offline-first**: Dexie/IndexedDB is the primary read path for the UI; Supabase is a sync target reconciled via a custom bidirectional sync engine (`src/core/sync/sync-engine.ts`), not a live query backend for most screens.

## 2. Routes Map — VERIFIED

Read in full: `src/routes/index.tsx` (466 lines).

- **Public/unauthenticated**: marketing/content pages (`/`, `/privacy`, `/terms`, `/contact`, `/features`, `/how-it-works`, `/solutions/:slug`, `/about`, `/pricing`, `/demo`, SEO/GEO landing pages, calculators, blog, `/partners`, `/partners/apply`, `/partners/signin`) — intentional, no data exposure risk at the route level.
- **Guest-only** (`GuestRoute`, redirects an already-signed-in user away): `/auth/welcome`, `/auth/signin`, `/auth/signup`, `/auth/forgot-password`, `/auth/accept-invite`.
- **Deliberately unguarded auth route**: `/auth/reset-password` — must render before any session exists (recovery-token landing page); the page itself validates the token. Documented in-code, intentional, not an oversight.
- **Admin** (`AdminRoute`): `/admin`, `/admin/users`, `/admin/partners(/:id)`, `/admin/performance` — gated client-side by a hardcoded admin-email check. **This client gate is backed by independent server-side checks on every admin-callable Edge Function/RPC found this audit** (see backend-audit.md) — a client bypass alone grants no real privilege, **except** on the Partner Program admin surface, which writes directly to tables relying solely on RLS (see security-audit.md Critical findings).
- **Partner portal** (`PartnerRoute`): nested layout under `/partners/portal`.
- **Feature routes** (daily-entry, production/enterprises, financials, inventory, reports, team, labor, payroll, invoicing, machinery, decision tools, health, procurement, animals, sync, worker tasks, settings): all wrapped in `ProtectedRoute`; several additionally restricted by `allowedRoles` (e.g. `/import/setup`, `/settings/farms` are owner/manager-only). No unguarded feature route found.
- Fallback `*` → redirect to `/`.
- **131 route components are lazy-loaded** (`React.lazy`) — see performance-audit.md.

## 3. Backend Services Inventory — VERIFIED

7 Edge Function source directories exist under `supabase/functions/`; **only 5 are currently deployed** (`npx supabase functions list`):

| Function | Deployed? | Purpose |
|---|---|---|
| `send-notice` | Yes | Admin-gated transactional notice sender (template or custom) |
| `send-welcome-email` | Yes | Self-service, idempotent welcome email on signup |
| `worker-auth` | Yes | Phone + invite-code based worker sign-in |
| `request-password-reset` | Yes | Public, branded password-reset sender (replaces Supabase's generic email) |
| `verify-subscription-payment` | Yes | Server-side Paystack verification before writing a subscription row |
| `alert-check` | **No** | Hourly cron-intended job to mirror client-side alert engine server-side |
| `weekly-report` | **No** | Weekly cron-intended job to email each org a farm summary |

**Finding (Medium/Informational):** `alert-check` and `weekly-report` exist in source, are referenced by a cron-schedule migration (`20240101000041_cron_jobs.sql`), and their own header comments describe them as live behavior ("alerts fire even with no device online") — but they are **not deployed**, so this behavior does not currently occur in production. Either deploy + schedule them, or correct the comments/expectations. Owner: backend. Dependency: none, safe to deploy independently once reviewed.

`_shared/` (cors, email-shell, templates, resend helpers) is shared code, not a deployable function.

## 4. Background Jobs — VERIFIED

- `supabase/migrations/20240101000041_cron_jobs.sql` schedules `alert-check` (hourly) and `weekly-report` (weekly) via `pg_cron` — **but see §3: the functions these schedules target are not deployed**, so these cron entries currently invoke nothing live, or fail silently/loudly depending on Supabase's behavior for a cron job pointing at an undeployed function. **NOT TESTED** — recommend checking `pg_cron` job-run history for errors.
- Client-side background sync: service worker registers a `'push-pending-data'` Background Sync tag when a push fails due to a network error (`sync-engine.ts`).

## 5. Environment Configuration — VERIFIED

All 5 env files read in full.

| File | Notable keys |
|---|---|
| `.env` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ENV` |
| `.env.development` | adds `VITE_APP_VERSION`, `VITE_PAYSTACK_PUBLIC_KEY` |
| `.env.production` | adds `VITE_SENTRY_DSN` (key present, **value empty**), `VITE_PLAUSIBLE_DOMAIN`, `VITE_GA` |
| `.env.example` | superset template, no real values |
| `.env.staging` | **placeholder values**: `VITE_SUPABASE_URL=https://staging-project.supabase.co`, `VITE_SUPABASE_ANON_KEY=staging-anon-key-replace-me`, `VITE_SENTRY_DSN=https://replace-me@sentry.io/project-id` |

**Finding (structural, High relevance to this whole audit's methodology):** there is **no real, provisioned staging environment** today. Every verification this session — including security-sensitive RLS and trigger changes — was performed directly against production via rolled-back SQL transactions and impersonated sessions, because there is nowhere else to test. This is noted throughout the other audit documents wherever it limits what could safely be verified.

All `.env*` files are confirmed **gitignored** (`git check-ignore -v`) — no secret leakage into version control found.

## 6. CI/CD — VERIFIED

Full contents of all three workflow files read: `ci.yml`, `deploy-staging.yml`, `deploy-prod.yml`.

- **`ci.yml`**: triggers on push to `main`/`develop` and PRs into `main`. Steps: `npm ci` → lint → typecheck → `npm test` → `build:staging` (using `STAGING_SUPABASE_URL`/`STAGING_SUPABASE_ANON_KEY` GitHub secrets — whether those secrets point at a real project or are also placeholders is **BLOCKED**, not readable from the repo).
- **`deploy-prod.yml`**: triggers **only** on pushing a `v*` git tag. Steps: install → `vercel pull`/`build`/`deploy --prod` → GitHub Release → a real post-deploy smoke test (`curl` the live homepage, fails the job on non-200 — this is a genuine, working check, just gated behind a trigger that isn't used, see below).

**Critical-to-operations finding: this pipeline is stale and is not how production actually gets deployed.**

- `git tag --list` → latest tag is `v0.8.7`, dated **2026-04-19**.
- `git log v0.8.7..HEAD --oneline | wc -l` → **208 commits** since that tag, including this session's entire body of work: the RLS self-reference fix, the CORS fixes, the $0-subscription-upgrade vulnerability fix, server-side quantity-limit enforcement and its own upsert-trigger bugfix, the entire email system build-out, and the homepage rebuild.
- **None of this has gone through the tag-triggered `deploy-prod.yml` pipeline.** All real deploys this session (and, per repo memory, historically) were performed via direct `vercel --prod` and `npx supabase functions deploy` / `db query --yes` CLI calls, bypassing the automated lint/typecheck/test/smoke-test gate entirely.
- **Practical consequence:** the CI gate that exists on paper has not gated any production change in at least 8 months of active development, including every security-relevant fix made this session.

## 7. Vercel Configuration — VERIFIED

`vercel.json` read in full.

- `buildCommand: npm run build:production`, static output, SPA rewrites for every app route → `/app.html` (correct dual marketing/app split).
- Permanent redirect apex → `www`.
- Immutable long-cache on `/assets/*`; short/no-cache on HTML and `sw.js` (correct PWA cache-busting).
- **Security headers present**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (geolocation/camera self, mic denied).
- **Security headers missing**: no `Content-Security-Policy` declared at all. No explicit `Strict-Transport-Security` declared in this file (Vercel may apply HSTS automatically for a custom HTTPS domain, but it is not asserted here — **NOT CONFIRMED**, would require a live response-header check against the production URL, which was not performed this pass as it falls slightly outside this fork's read-only repo-inspection remit). `X-XSS-Protection` is present but is a deprecated no-op header in modern browsers — harmless, not meaningful protection.
- No `functions` block in `vercel.json` — confirms the app ships no Vercel serverless/edge functions of its own; all backend logic lives in Supabase Edge Functions.

## 8. Single Points of Failure — SUSPECTED (synthesized, not independently load-tested)

1. **One Supabase project** serves auth, Postgres, Edge Functions, and cron for 100% of users — no DR replica, no real staging project to rehearse risky changes against.
2. **One Vercel project/deployment** for the entire frontend — Vercel's platform supports instant rollback to a prior deployment (verified capability, see disaster-recovery.md), but this has never been exercised/drilled.
3. **Resend** is the sole transactional email path (password reset, welcome, admin notices, weekly reports, alerts) — no fallback provider.
4. **Paystack** is the sole payment processor — no fallback.
5. **No real staging environment** — a structural risk affecting every other finding in this audit set, not a one-off oversight.
6. **Sentry wired in code but not confirmed active in production** (empty DSN in `.env.production`; whether a real DSN is set in Vercel's actual environment variables is unconfirmed from the repo) — see operational-readiness.md.

## 9. What This Document Does Not Cover

- RLS/schema-level detail → see database-audit.md
- Dependency vulnerability scan → see security-audit.md
- Live HTTP response-header verification against the production URL → NOT TESTED this phase
- GitHub Actions secret contents → BLOCKED, inaccessible from the repository
