# Security Audit

**Audit area:** L (security), plus the security-relevant RLS findings surfaced while auditing areas B/C
**Method:** Read-only code/config inspection, live read-only `pg_policies`/schema queries, `npm audit`, one safe/read-only anonymous HTTP reproduction (no auth bypass, no data mutation, no fuzzing, no load/DoS testing against production — per the audit's safety rules).

---

## Critical Findings

### C1. Anonymous enumeration of `team_invites` — PII leak + live invite-code harvesting

**Severity: Critical** | **Status: VERIFIED (reproduced live, read-only)**

Two `anon`-role RLS policies on `team_invites` (`"anon invite lookup"`, `"anon_invite_lookup"`, migration 009) use `USING (true)` — unconditionally readable by anyone, authenticated or not. The migration comment's stated rationale ("you need to already know the code") is not enforced by this predicate; RLS restricts *which rows a query may return*, not *what filter the caller must supply*.

**Reproduction (safe, read-only, public anon key only):**
```
GET /rest/v1/team_invites?select=id
→ HTTP 200, Content-Range: 0-6/7  (all 7 rows returned, unfiltered, no invite_code supplied)
```
Exposed columns include `invite_code`, `email`, `phone`, `full_name`, `role`, `organization_id`, and assigned-location/infrastructure id arrays.

**Impact:** any unauthenticated party can list every pending/redeemed invite across every organization — leaking PII and, more seriously, harvesting live, unexpired `invite_code` values that can be redeemed to join any organization as an unintended team member.

**Suggested fix:** move invite lookup-by-code behind a `SECURITY DEFINER` RPC that requires the code as an explicit argument (pattern already used elsewhere in this codebase — `create_organization_for_owner`, `admin_list_registered_users`), then drop both anon SELECT policies. Full detail and validation plan: database-audit.md §3.

**Owner:** backend/database. **Dependency:** sequence RPC-first, then client cutover, then policy drop (don't drop before client is updated).

---

### C2. `partners_update_own` RLS allows any partner to self-promote

**Severity: Critical** | **Status: VERIFIED (live `pg_policies` read)**

```
tablename: partners | cmd: UPDATE | policyname: partners_update_own
qual: (user_id = auth.uid())   with_check: null
```
No `with_check` means Postgres falls back to the `USING` clause for write validation too — a partner can `UPDATE` **any column** on their own row, including `partner_type`. `AdminPartnersPage.tsx:448` performs exactly `supabase.from('partners').update({ partner_type: 'super' }).eq('id', newId)` directly from the client. Any authenticated partner can issue that identical call against their own row and self-grant `'super'` status, which the `super_partner_view_subpartners` policy then uses to unlock visibility into sub-partners' referral data.

**This is the same bug class as the subscriptions $0 self-upgrade vulnerability already fixed this session (migration 051)** — same root cause (an admin-only UI action implemented as a direct client write to a table instead of through a server-verified function/RPC) — just not yet applied to the partner program.

**Suggested fix:** add an explicit `with_check` that disallows a non-admin caller from changing `partner_type` (or better: move `partner_type` promotion into a `SECURITY DEFINER` admin-gated RPC, mirroring `verify-subscription-payment`'s pattern, and drop client-side direct writes to that column entirely).

**Owner:** backend/database. **Dependency:** none, can ship independently of C1/C3.

---

### C3. `partner_payouts_insert_own` allows fabricating a "paid" payout

**Severity: Critical** | **Status: VERIFIED (live policy + schema read)**

```
with_check: (partner_id IN (SELECT id FROM partners WHERE user_id = auth.uid()))
```
only restricts `partner_id` ownership — **no restriction on `status` or `total_amount`**. `status` has a CHECK constraint but it legitimately permits `'paid'` as a value (`CHECK (status = ANY ('{requested,processing,paid,rejected}'))`); `total_amount numeric NOT NULL` has no default and no bound. A partner can directly `INSERT {partner_id: <own>, status:'paid', total_amount: 999999, paid_at: now()}` — fabricating proof of a payout that never happened, with no server-side verification whatsoever.

**Suggested fix:** INSERT should only ever be allowed with `status='requested'` (add that constraint to `with_check`); transitions to `processing`/`paid`/`rejected` should only happen via an admin-gated path, mirroring the `verify-subscription-payment` pattern used to close the equivalent subscriptions hole.

**Owner:** backend/database. **Dependency:** none.

---

### Cross-reference: High-severity finding that compounds with C1

**`worker-auth` is a fully public (`verify_jwt:false`), unrate-limited authentication endpoint** accepting `{phone, inviteCode}` with `Access-Control-Allow-Origin:'*'`. In isolation this is Medium-High (invite codes are 6 chars from a 31-char alphabet, ≈887M combinations, not casually guessable) — but it directly compounds with C1: an attacker who harvests real phone numbers and invite codes via the `team_invites` enumeration bug can use `worker-auth` as a frictionless, unrate-limited redemption path. Full detail in backend-audit.md §1.

---

## Other Findings

### 1. Dependency vulnerabilities — VERIFIED, High

`npm audit` (production dependencies): **0 Critical / 7 High / 2 Moderate / 0 Low**, 9 total, **all with `fixAvailable: true`**. Only 2 distinct packages implicated:

- **`zod` 4.3.6** (direct dependency, used for all form validation including auth forms) — High: "Zod can exhaust memory while validating oversized constrained collections" (GHSA-mrhx-c7xc-m3w5), vulnerable range `<4.6.6`. **Fix: bump to ≥4.6.6.**
- **`ws` 8.19.0** (transitive, via `@supabase/realtime-js`) — 2× High DoS advisories (tiny-fragment memory exhaustion, unbounded pong) + 1 Moderate (uninitialized memory disclosure), vulnerable range `<8.21–8.23`. Practical exploitability is low here since this `ws` instance acts only as a *client* connecting to Supabase's own Realtime endpoint, not a server accepting arbitrary connections — but it's a real, fixable transitive exposure (requires a `@supabase/supabase-js` bump or an npm `overrides` pin).

**Suggested fix:** bump `zod` directly; bump/override `ws` via the Supabase SDK update or an explicit `overrides` entry. Owner: frontend. Low risk, run the test suite after.

### 2. XSS — VERIFIED, Medium

Only two raw-HTML-injection points exist in the codebase:
- `src/shared/components/JsonLd.tsx:18` (`dangerouslySetInnerHTML`) — **not exploitable**: input is always static, developer-authored SEO schema, never user data; `type="application/ld+json"` isn't executed by browsers.
- **`supabase/functions/_shared/templates.ts` → `_shared/email-shell.ts`**: `<h2>${opts.heading}</h2>` with **no escaping at all**. `send-welcome-email/index.ts:71` feeds this `appUser.full_name` — a free-text field the user sets at signup — unescaped into the email's raw HTML.
  - **Impact today is self-targeted only**: every current template using `vars.name` sends to the same user whose name it is — no cross-user injection path exists today. Worst case now: a user whose own `full_name` contains `<script>` tags gets a malformed-looking email in their own inbox.
  - **Real risk is systemic, not this one instance:** `renderEmailShell`/`renderEmailText` provide **zero escaping primitive**. Any *future* template that puts one user's name/text in front of a *different* recipient (e.g. a team-invite email showing the inviter's name) would be vulnerable with no defense-in-depth.

**Suggested fix:** add an `escapeHtml()` helper to `email-shell.ts` now, applied to all interpolated template variables, before any cross-user template is added. Owner: backend. Cheap, no dependency.

### 3. CSRF — N/A (verified reasoning, not a gap)

Confirmed via `src/core/config/supabase.ts:11` / `supabase-partner.ts:14`: `storage: window.localStorage` — a Bearer-token-in-header architecture, not cookie/session-based. A malicious cross-site page cannot make the browser auto-attach a localStorage-held token to a forged request, which is CSRF's prerequisite. Correctly out of scope.

**Note:** this does mean **XSS impact is higher-stakes than in a cookie-session app** (a successful XSS could read the token from localStorage directly, not just ride an existing cookie session) — raising the real-world importance of item 2's systemic escaping gap even though no concrete cross-user exploit exists today.

### 4. Injection — VERIFIED, clean

No raw/string-concatenated SQL anywhere. All client `.rpc()` calls use parameterized named arguments via supabase-js (PostgREST-bound). Zero raw SQL template literals found in any Edge Function. No injection surface found.

### 5. Cookies / session configuration — VERIFIED (no anomaly), NOT FULLY CONFIRMED (exact TTL value)

`supabase config diff` shows no declared override for `auth.jwt_expiry` or refresh-token rotation — production runs on Supabase's platform defaults, not a dangerously extended custom value. The diff does surface that MFA (TOTP) is *available* at the platform level though no enrollment UI exists in the app (unused capability, not a flaw). Exact numeric JWT TTL not independently pinned beyond "no override exists" — would require dashboard access to confirm the literal value.

### 6. Upload validation — VERIFIED, Low/Informational

No `storage.from(...).upload(...)` call exists anywhere in `src/` — **there is currently no live file-upload feature in the app.** One Storage bucket is defined server-side (`farm-photos`, migration 040): private, **5 MB size limit + MIME type restricted to image/jpeg,png,webp enforced at the Storage API level** (not just client-side), with folder-scoped RLS tying access to `get_user_org_id()`. Correctly built but currently dead/unused infrastructure.

CSV import (`src/features/import/`) is parsed entirely client-side (papaparse), never uploaded to a server endpoint; rows are capped via `template.maxRows` before any DB write, and every resulting row passes through the same RLS/quantity-limit triggers as manual entry. No file-size check before parse — only risk is hanging the user's own browser tab on a huge local file, not a server-side DoS vector.

### 7. Secrets / logging hygiene — VERIFIED, clean

- All `.env*` files confirmed gitignored (`git check-ignore -v`).
- No hardcoded `sk_live_`/`re_` key patterns found in any committed source.
- Every `console.error` across all Edge Functions logs only error objects/messages — none log full request bodies, auth headers, or tokens.

### 8. Admin authority model — VERIFIED, Low-Medium (accepted tradeoff, not a bug)

`send-notice`'s `claims.email === ADMIN_EMAIL` is confirmed an **exact strict-equality comparison**, never concatenated/interpolated into a query or template — no injection risk from the hardcode itself. Reasonable for current single-admin scale. Real downsides worth recording: rotating/adding an admin requires a code change + redeploy, not a DB update; no audit trail of *which* admin took an action if this ever becomes multi-admin. Recommend a `role='admin'` column/table only if/when a second admin is actually added — not urgent now.

---

## Summary Table

| # | Area | Finding | Severity | Status |
|---|------|---------|----------|--------|
| C1 | RLS | Anonymous `team_invites` enumeration + invite-code harvesting | **Critical** | VERIFIED (reproduced) |
| C2 | RLS | Partner self-promotion to `'super'` | **Critical** | VERIFIED |
| C3 | RLS | Fabricated `'paid'` partner payouts | **Critical** | VERIFIED |
| — | Auth | `worker-auth` fully public, unrate-limited | High | VERIFIED |
| 1 | Dependencies | `zod`, `ws` vulnerabilities (7 High, 2 Moderate) | High | VERIFIED |
| 2 | XSS | Email template heading/body unescaped (systemic gap) | Medium | VERIFIED |
| 3 | CSRF | N/A — Bearer-token architecture | — | VERIFIED non-issue |
| 4 | Injection | None found | — | VERIFIED clean |
| 5 | Session config | No anomaly; exact TTL unconfirmed | Low | VERIFIED / NOT FULLY CONFIRMED |
| 6 | Uploads | No live upload feature; dormant bucket correctly configured | Low/Info | VERIFIED |
| 7 | Secrets/logging | Clean | — | VERIFIED clean |
| 8 | Admin model | Hardcoded email, accepted tradeoff at current scale | Low-Medium | VERIFIED |

**Net assessment:** three Critical, unauthenticated/under-authenticated data-integrity and fraud vectors are live in production today (C1–C3), plus one High-severity unauthenticated auth endpoint that compounds with C1. None of these were present in, or introduced by, this session's own prior fixes — they are pre-existing gaps in the partner-program and invite-system surfaces, surfaced for the first time by this audit. They should be treated as the highest-priority items in remediation-plan.md.
