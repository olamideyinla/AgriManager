# Backend / API Audit

**Audit areas:** B (backend/API), D (authentication & permissions), E (farm workflow modules — backend/calculation portion)
**Method:** Full read of every Edge Function source file; live read-only `pg_policies`/schema queries; live `npx supabase functions list`. No production writes, no auth bypass attempted against live endpoints.

---

## 1. Edge Functions Inventory & Per-Function Audit — VERIFIED

| Function | Auth gate | Input validation | Error leakage | Idempotent? | Rate limit | CORS |
|---|---|---|---|---|---|---|
| `send-notice` | Admin-only (`claims.email===ADMIN_EMAIL \|\| service_role`), `index.ts:35-42` | Minimal (template-or-custom shape check) | Genericized on 500 | Yes (no DB side effect) | None (admin-only, acceptable) | `withCors` ✓ |
| `send-welcome-email` | Self-only, uid from JWT | N/A | Not security-relevant (low risk) | Yes (`welcomed_at` gate) | None (self-only, low abuse value) | `withCors` ✓ |
| `request-password-reset` | Public by design | email required | Deliberately generic always | Yes | Yes — `password_reset_throttle`, 60s | `withCors` ✓ |
| `verify-subscription-payment` | JWT-derived org, re-verifies with Paystack | Validates plan/period/amount | Acceptable | Yes (`paystack_reference` check before write) | None — acceptable, gated by requiring a real Paystack reference | present |
| **`worker-auth`** | **`verify_jwt:false` — fully public**, `Access-Control-Allow-Origin:'*'` | phone+inviteCode required | Returns raw `createErr.message` to caller; always HTTP 200 with error in body | **No** | **None** | Wide open |
| `alert-check` | No caller-auth check in code at all (`_req` unused) | N/A | `err.message` returned on 500 | Dedup via `recentAlertExists` — OK | N/A (cron-only by design) | N/A — **not currently deployed**, see system-architecture.md §3 |
| `weekly-report` | No caller-auth check in code | N/A | `err.message` leaked in per-org error array | Not dangerous (resend-only) | N/A | N/A — **not currently deployed** |

### HIGH — `worker-auth` is a fully public, unrate-limited authentication endpoint

**File:** `supabase/functions/worker-auth/index.ts`
**Evidence:** `verify_jwt:false` (confirmed via `supabase functions list`) + `Access-Control-Allow-Origin:'*'` (`index.ts:4`) — any origin, no API key, can `POST {phone, inviteCode}`.

The worker's actual Supabase Auth password is set to the invite code itself (`index.ts:68,94`). Invite codes are 6 characters from a 31-character alphabet (`InviteMemberForm.tsx:32-37`, ambiguous characters excluded) ≈ 887M combinations — not casually guessable in isolation, but **there is zero rate limiting or lockout** on this endpoint, unlike the password-reset path (`password_reset_throttle`). A targeted attacker who knows (or can enumerate — see security-audit.md's `team_invites` finding) a specific worker's phone number can brute-force at whatever rate the edge runtime allows, with no cooldown. A successful guess yields a full session token.

**Risk:** Medium-High in isolation; **compounds directly with the Critical `team_invites` enumeration finding in security-audit.md** — an attacker can pull real phone numbers and invite codes from the enumeration bug, then use `worker-auth` as a second confirmation/entry path with no friction.

**Suggested fix:** add a per-phone throttle table (same pattern as `password_reset_throttle`), restrict CORS to the real app origin only, add a short exponential lockout after N failed attempts. Owner: backend. Dependency: none, can ship independently.

## 2. Authentication / Authorization — Route Guard vs. Server Enforcement — VERIFIED

`ProtectedRoute.tsx`/`AdminRoute.tsx` (`src/shared/components/ProtectedRoute.tsx`) gate purely client-side on `user?.email !== ADMIN_EMAIL` (hardcoded `olamide.eyinla@gmail.com`). **This is backed by independent server-side checks on every admin-callable surface found** — `send-notice`'s JWT-email check, `admin_list_registered_users()`'s `auth.email() = '...'` gate inside the SQL function itself. A client-side bypass of the route guard alone grants no real privilege on these surfaces.

**Exception — the Partner Program admin pages do not follow this pattern.** They write directly to `partners`/`partner_commissions`/`partner_payouts` tables, relying solely on RLS rather than a server-verified function. This is where the Critical findings in security-audit.md live (`partners_update_own` self-promotion, `partner_payouts_insert_own` fabricated payouts) — flagged here as a backend-audit item because the *pattern* (admin UI writing directly to a table instead of through a verified RPC) is the same root cause already fixed once this session for the subscriptions table (migration 051) and not yet applied to the partner program.

`auth-store.ts`'s `onAuthStateChange` only explicitly handles `SIGNED_OUT`/`TOKEN_REFRESHED`/`USER_UPDATED`, not `SIGNED_IN`/`PASSWORD_RECOVERY` — a known, already-documented quirk from earlier this session, worked around in `ResetPasswordPage` via explicit sign-out + redirect-to-signin. Not a new finding; confirmed it's the only place this matters.

## 3. RLS Spot-Checks (Role Enforcement) — VERIFIED (sampled)

Sampled 10+ RLS policies across daily-record tables (broiler/cattle/crop/custom-animal). Their `INSERT`/`UPDATE`/`DELETE` policies correctly scope by `user_can_access_enterprise()` plus a role allowlist. **VERIFIED sound** — note: an initial pass that queried `pg_policies` without the `with_check` column produced a false-positive suspicion here; re-querying with `with_check` included confirmed they're properly restricted. (Recorded as a methodology note: always read both `qual` and `with_check` when auditing a policy — `qual` alone is insufficient, as the two Critical findings in security-audit.md demonstrate.)

## 4. Farm Workflow Modules — Discovery (Area E) — VERIFIED

`src/features/` contains 24 modules. Production/livestock-adjacent: `enterprises` (sub-modules: animals, broilers, cattle, crops, custom, fishery, layers, pigs, rabbit, plus shared records/budget), `daily-entry` (per-type entry forms), `health` (schedules, protocols, withdrawal tracking), `machinery`, `inventory`, `financials` (incl. accounts receivable, recurring transactions, budgets), `invoicing`, `payroll`, `procurement`, `labor`/`worker-tasks`, `reports` (batch comparison, production efficiency, loan readiness), `decision-support` (break-even/feed-cost/market-price calculators), `alerts`. Non-farm: `admin`, `auth`, `settings`, `sync`, `landing`, `blog`, `partners`, `calculators` (public marketing calculators, distinct from `decision-support`).

### Traced flow: unit economics / cost-per-unit (`src/core/database/hooks/use-unit-economics.ts`) — VERIFIED

- All per-unit cost formulas (cost/egg, cost/kg meat, cost/liter milk, cost/kg fish, cost/kg harvest) are computed **client-side only**, live from local Dexie data via `useLiveQuery`. **There is no server-side recomputation or verification of these numbers** — they are exactly as accurate as what has synced to the specific device viewing them. **NOT TESTED:** whether the UI shows a staleness indicator when sync is behind.
- Division-by-zero is consistently guarded (`Math.max(x,1)`, explicit `>0` checks) — no `Infinity`/`NaN` crash risk. Low severity, no fix needed.
- **SUSPECTED, Low:** fish biomass is a hardcoded heuristic, not a measurement — `estimatedBiomassKg = totalFeedKg * 0.25`, with the code's own comment calling it a "proxy." Recommend confirming the UI labels this as an estimate rather than a fact, since it could influence a user's pricing/break-even decisions if taken literally.
- **Design note, not a defect:** `costPerBird` divides by `initialStockCount`, not `currentStockCount`, across layers/broilers/cattle/generic — amortizes cost across original flock size including mortality. Defensible accounting, but may not match a user's intuitive expectation. Worth a product-level confirmation, not a code fix.

### Confirmed defect: a financial alert can never fire — VERIFIED (High)

**File:** `src/core/services/alert-engine.ts:214`
```ts
.filter(t => t.date >= from)
```
`t.date` is a string (ISO date); `from` is a `Date` object. Per JS coercion, this becomes `ToNumber(dateString) >= epochMs`, and `Number("2026-12-30")` is `NaN` — the comparison is **always false**. Every financial transaction is filtered out before the "month-to-date costs approaching revenue" alert (`finCostExceedingRevenue`) evaluates, so **it can never fire, under any real data, for any user.** This is a shipped, silent, dead feature — no crash, no visible error, it just never triggers.

This was caught by a test that is currently **skipped** (not deleted) with the comment `SKIPPED: engine date-comparison bug` — `src/core/services/__tests__/alert-engine.test.ts:391` — meaning this is a **known, already-diagnosed, deliberately-left-unfixed bug**, not a new discovery. Cross-referenced in test-results.md.

**Suggested fix:** compare as `new Date(t.date) >= from`, or normalize both sides to the same representation before comparing. Trivial fix, isolated to one function; validation plan: un-skip the existing test and confirm it passes, add a regression test for the exact NaN-coercion case. Owner: backend. No dependency.

## 5. What This Document Does Not Cover

- Full RLS policy inventory across all 64 tables → database-audit.md
- `team_invites` anonymous-enumeration and partner-program Critical findings in full → security-audit.md
- Sync engine internals (push/pull/merge/concurrency) → database-audit.md (data integrity section)
