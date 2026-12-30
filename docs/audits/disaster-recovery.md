# Disaster Recovery / Backup Audit

**Audit areas:** K (backup/disaster recovery), I (resilience)
**Method:** Live read-only `npx supabase backups list` / `npx supabase migration list --remote` / `vercel ls`, full read of relevant resilience code paths (sync engine retry logic, auth session handling, payment verification error handling). **No restore test was performed** — there is no real staging/throwaway Supabase project available this session (`.env.staging` contains placeholder values), and attempting a restore against production would violate the audit's explicit safety rules. This document reports current configuration and code-level resilience honestly; it does not claim recoverability that has not been demonstrated.

---

## 1. Backup Posture

**Physical backups — VERIFIED running.** `npx supabase backups list` (read-only) returned real data: **8 daily `COMPLETED` physical backups**, region `eu-west-1`, dated 2026-12-23 through 2026-12-30 (one per day, ~04:23 UTC). `walg_enabled: true`.

**PITR — VERIFIED disabled.** Same output: `"pitr_enabled": false`. Recovery granularity is limited to the daily snapshot boundary, not continuous.

**Severity: Medium.** Maximum possible data loss in a database-destruction scenario ≈ time since the last completed daily backup, up to ~24 hours.

**Restore capability — NOT TESTED (by design, per safety rules).** `supabase backups restore` exists as a command but is destructive; there is no isolated staging project to safely exercise it against. **No restore has ever been verified to work.** The existence of backups should not be read as proof of recoverability — an untested backup is an assumption, not a demonstrated capability.

**Suggested next step (requires approval, not performed this phase):** provision a real, throwaway Supabase project, restore a recent backup into it, and verify the data is intact and queryable. This is the only way to convert "backups exist" into "backups work."

## 2. Migration Rollback Readiness

**VERIFIED gap: migration tracking is desynced from reality.** `supabase migration list --remote` shows the remote migration-history table recording only 12 entries (`001`–`012`, non-timestamp IDs, likely a pre-existing baseline applied via the dashboard before this project's CLI-based workflow began), while **all 55 local migration files** (`20240101000000`–`20240101000054`) show as unapplied in that tracking table — even though they are demonstrably applied in practice (confirmed live by this session's own work, e.g. migration 054's effects were verified directly against the database).

This is a direct consequence of applying migrations via raw `db query --file` execution rather than `supabase db push` (a known, documented workaround for this project — see `supabase-deploy-quirk` memory, since the CLI historically couldn't reach this project through its normal linked-push path).

**Practical risk:** `supabase db push` cannot currently be trusted to show accurate pending/applied state. A future teammate running it could get confusing or conflicting results, or could accidentally attempt to re-apply already-applied migrations.

**No down-migrations exist** — all 55 files are additive (CREATE/ALTER only, no corresponding rollback statements).

**De facto rollback runbook, real but undocumented:** a bad migration is fixed by hand-writing a corrective forward migration — migration 054 fixing a bug introduced by migration 052 is the live, proven precedent from this very session. There is no tooling for an automatic down-migration; this manual pattern is the actual process in use today.

**Suggested fix:** reconcile the migration tracking table with reality (document or repair via `supabase migration repair`), and write down the "fix forward" pattern as the official rollback runbook since it's already what's being done in practice. Owner: database/backend.

## 3. Deploy Rollback (Frontend)

**VERIFIED capability, NOT TESTED in practice.** `vercel ls` (read-only) shows Vercel retains full production deployment history (13+ recent "Ready" deployments visible), and Vercel's platform supports instant rollback/promotion of any prior deployment via dashboard or `vercel rollback`. This is a genuine platform guarantee — but there is no evidence a rollback has ever actually been performed. It should be treated as an available capability, not a drilled, proven procedure.

**Operational gap, cross-referenced from operational-readiness.md:** `deploy-prod.yml` (the tag-triggered CI/CD pipeline with lint/typecheck/test/build/smoke-test gates) exists but has not been the actual deploy path for at least 8 months — all real deploys went via direct `vercel --prod` CLI calls. This means there's no enforced guarantee that what's currently live passed any automated check before shipping.

## 4. Resilience Code Paths (read, not production-load-tested)

- **Supabase unreachable during sync — VERIFIED graceful.** `sync-engine.ts`'s retry wrapper: offline → registers a Background Sync tag and returns cleanly; 401 → one `refreshSession()` attempt + retry; transient network error → one inline retry, then defers to background sync. No hard failure surfaced to the user for transient issues.

- **Expired session — VERIFIED handled via forced sign-out, with a minor UX gap.** supabase-js emits `SIGNED_OUT` when token refresh ultimately fails, and `auth-store.ts`'s listener clears state on that event — so the user is cleanly bounced to sign-in rather than left in a broken state. There is no distinct "your session expired, please sign back in" message versus a plain logout — a minor UX gap, not a functional one.

- **Failed email sends — VERIFIED fire-and-forget, confirmed non-fatal, confirmed unrecoverable without manual action.** `triggerWelcomeEmail` and the other email-send call sites are bare `fetch(...).catch(() => {})` — a dropped welcome or password-reset email has zero automatic retry and zero alerting (cross-reference operational-readiness.md §4: no alerting exists to even detect a Resend outage). Acceptable for the welcome email (non-critical); more consequential for password-reset, where a user genuinely locked out has no automated retry and must notice and ask again.

- **No remote file-upload surface exists** — grepped `src/` for `storage.from`/`supabase.storage`, zero matches. File inputs in expense/machinery forms are local-only, consistent with this project's documented "base64 hardening, no object storage" architecture decision. "Failed upload" is therefore not a distinct failure mode here; it's covered by the sync-engine resilience above.

- **Paystack verification failure — VERIFIED well-designed and safe, with two specific gaps.** `verify-subscription-payment/index.ts` has **no explicit timeout/`AbortController`** on its Paystack `fetch` call (Medium severity — a hung Paystack API could hang the edge function indefinitely rather than failing fast). On any failure, the client (`SubscriptionPaymentPage.tsx`) shows: *"Payment received but we could not activate your plan... Please contact support with reference: {reference}"* — surfaces the Paystack reference to the user, and because the function checks `existing.paystack_reference` before writing, a retried/support-driven re-verification with the same reference is provably idempotent (no double-charge, no duplicate write risk). This is a genuinely safe recovery path, just not self-service — it requires contacting support rather than an in-UI retry button.

## 5. Runbooks

**VERIFIED absent.** Searched `docs/` for runbook/incident/RPO/RTO language. `docs/SYNC_RELIABILITY_AUDIT.md` documents application-level self-healing (phantom-org repair, RLS-blocked-chain recovery) — real and relevant to data integrity, but **not** an infrastructure incident-response or disaster-recovery runbook. No documented procedure exists today for "the production database needs restoring" or "what do we do during a Supabase/Vercel outage."

## 6. Proposed RPO / RTO — PROPOSAL ONLY, requires approval, not a claim of current capability

- **RPO ≈ 24 hours**, bounded by the daily-backup cadence with PITR off. This is tightenable to near-zero by enabling PITR if the current Supabase plan supports it — worth checking as a low-effort improvement.
- **RTO: unknown / untested.** No restore drill has ever been run, so no honest recovery-time figure can be stated. **Recommend a one-time isolated restore test** (new throwaway Supabase project, restore a backup into it, verify data integrity) before this application is treated as handling anything mission-critical without qualification.

## Summary Table

| Area | Status |
|---|---|
| Daily physical backups | VERIFIED running |
| PITR | VERIFIED disabled (RPO gap, ~24h) |
| Restore actually works | **NOT TESTED** — no safe way to test without a staging project |
| Migration history tracking | VERIFIED desynced from actual applied schema |
| Deploy rollback (Vercel) | VERIFIED available as a platform capability, NOT TESTED in practice |
| CI deploy gate vs. actual deploy path | VERIFIED gap — gate exists, bypassed by real practice |
| Sync engine offline/network resilience | VERIFIED graceful |
| Session-expiry handling | VERIFIED graceful, minor UX gap |
| Failed email sends | VERIFIED non-fatal but unrecoverable without alerting |
| Payment-verification failure handling | VERIFIED safe/idempotent; no fetch timeout; no self-serve retry |
| Incident/DR runbook | VERIFIED absent |

**Overall DR posture conclusion: a real but unverified and partially undocumented safety net.** Backups exist and are running; nothing about actual recoverability has been proven. This should be read as "not obviously unrecoverable," not as "recoverable" — those are different claims, and only a real restore test can upgrade one into the other.
