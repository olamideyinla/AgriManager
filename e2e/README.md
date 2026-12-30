# E2E suite

Runs against **real production** (`https://www.agrimanagerx.com`) — there is no staging Supabase project for this app (see `docs/audits/system-architecture.md` §5). Each test creates its own disposable, uniquely-tagged account (`olamide.eyinla+e2e-<timestamp>-<random>@gmail.com`) and deletes it (`e2e/support/test-account.ts`) in an `afterAll` hook, which runs even when the test fails. Never touches real user data.

## What's covered

- **`signup-first-entry.spec.ts`** — a brand-new owner signs up, completes onboarding with one Laying Hens unit, records today's egg/feed data, and sees it on the dashboard.
- **`signin-sync.spec.ts`** — same setup, then a real sign-out + sign-back-in (actual password auth, not just a lingering session), confirming the account's data round-trips through the server.

## What's deliberately NOT covered

**The Paystack payment flow.** No real Paystack test-mode key (`pk_test_`/`sk_test_`) is configured anywhere for this project — only the live key is wired up in production (`.env.development`/`.env.example` only have placeholder test-key values). Automating a payment against production with only a live key would risk an actual charge, so this was skipped rather than built unsafely. If a Paystack test-mode key pair becomes available, add a `payment.spec.ts` following the same pattern.

## Running locally

```
SUPABASE_SERVICE_ROLE_KEY=<the real key> npm run test:e2e
```

The service-role key is required for cleanup (deleting the test account afterward) — never committed, read from the environment only. Without it, `cleanupTestAccount` throws clearly rather than silently leaving real rows in production.

## CI

`.github/workflows/e2e.yml` runs this suite on every push to `main` and on manual dispatch — deliberately not on every PR, since that would touch production on untrusted branches. Requires the `SUPABASE_SERVICE_ROLE_KEY` repository secret (already set).
