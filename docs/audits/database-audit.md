# Database / Supabase (PostgreSQL) Audit

**Audit areas:** C (Supabase/PostgreSQL), F (data integrity)
**Method:** Live read-only queries only (`npx supabase db query --linked --read-only`), full migration-file review, full read of `src/core/sync/sync-engine.ts` (905 lines) and `conflict-resolver.ts`. No writes performed against production.

---

## 1. Migration Inventory — VERIFIED

55 migrations, `20240101000000` → `20240101000054`, single linear timeline (no branching). Notable waves:

- Initial schema/RLS (000–003)
- Module buildout — team invites, subscriptions, invoicing, payroll, partners (007–018)
- "Phase 1–5" feature buildout (020–026)
- **Four consecutive RLS-hardening passes**: 029 `fix_rls_security` → 030 `fix_security_warnings` → 031 `fix_security_warnings_patch` → 032 `fix_remaining_warnings` — evidence of a prior Supabase Security Advisor remediation sweep
- Sync/tombstone hardening (044–046)
- This session's fixes: 048 (RLS self-reference), 049–050 (notification/welcome flags), 051 ($0-subscription lockdown), 052/054 (quantity-limit triggers + upsert-bug fix), 053 (reset throttle)

Already-fixed issues (048, 051, 052/054) are cited as remediated throughout this document, not re-audited.

## 2. RLS Coverage — VERIFIED, clean

```sql
select relname, relrowsecurity from pg_class
where relnamespace='public'::regnamespace and relkind='r';
```
**All 64 public tables have RLS enabled.** None disabled.

## 3. CRITICAL — Anonymous enumeration of `team_invites`, including redeemable invite codes

**Evidence:** `pg_policies` shows two separate `anon`-role SELECT policies on `team_invites`, both `USING (true)`: `"anon invite lookup"` and `"anon_invite_lookup"` (migration 009, apparently duplicated by a later unidentified statement — redundant as well as risky).

The migration's own comment states the security model is "exposing invite data is acceptable because you need to already know the code" — but a `true` RLS predicate does not enforce that; RLS restricts *rows returned for a given query*, not *which filters the caller is required to supply*. **Verified by live reproduction** (safe, read-only, public anon key only, no PII extracted beyond confirming the shape):

```
GET /rest/v1/team_invites?select=id   (anon key only, no invite_code filter supplied)
→ HTTP 200, Content-Range: 0-6/7   (ALL 7 rows returned, completely unfiltered)
```

Schema confirms the exposed columns include: `invite_code` (the "secret" itself), `email`, `phone`, `full_name`, `role`, `organization_id`, `assigned_farm_location_ids`, `assigned_infrastructure_ids`.

**Impact:** any unauthenticated party can list every pending/redeemed invite across every organization — leaking PII (name/phone/email) and, more seriously, harvesting live `invite_code` values to redeem unexpired invites and join any organization as a team member they were never invited to.

**Severity: Critical.**

**Suggested fix:** RLS alone cannot express "only return a row when the caller already supplied the exact code" (RLS can't see the client's `WHERE` clause). Drop both anon SELECT policies and move invite-lookup-by-code behind a `SECURITY DEFINER` RPC (e.g. `get_invite_by_code(code text)`) that takes the code as an explicit argument and returns at most one matching, unexpired row — the same pattern already used elsewhere in this codebase (`create_organization_for_owner`, `admin_list_registered_users`). Requires a corresponding client change (call the RPC instead of `.select().eq('invite_code', ...)`), but is otherwise additive and low-risk. Owner: backend/database. Dependency: coordinate client change with the RPC deploy (sequence: ship RPC first, verify, then switch client, then drop the old policies — don't drop before the client is updated).

**Validation plan:** after fix, repeat the exact anonymous GET above and confirm 0 rows / 401 / empty result; confirm a legitimate invite-redemption flow (`/auth/accept-invite`) still works end-to-end via the new RPC.

## 4. `organizations` INSERT Policy — Reviewed, Not a Vulnerability

`org_insert ... WITH CHECK (true)` for `authenticated` looks alarming in isolation, but its own migration comment (035) documents the reasoning correctly: SELECT/UPDATE remain scoped by `get_user_org_id()`, so a spammed row is never readable by its creator or anyone else.

**Residual finding (Low):** no rate limit on this insert — a malicious authenticated user could bulk-insert orphan `organizations` rows (storage bloat / minor nuisance, not a confidentiality issue).

## 5. Tenant / Farm Isolation — VERIFIED for the core chain, NOT TESTED exhaustively

`organizations` → `farm_locations` → `infrastructures` → `enterprise_instances` all resolve through `get_user_org_id()` / `infra_in_user_org()` / `user_can_access_enterprise_infra()`. `app_users` is scoped by org plus the `enforce_owner_active`/`enforce_user_limit` triggers.

Spot-checked `financial_transactions`, `inventory_items`, `animal_records` — all correctly join back to `organization_id`/`enterprise_instance_id`. **This was not an exhaustive re-derivation of all ~30 production-record tables' policies line-by-line** (time-boxed this pass) — recommend a dedicated follow-up enumerating every record-table policy individually before calling tenant isolation fully verified end-to-end. Status: **NOT TESTED (exhaustively)** for the long tail of record tables beyond the ones sampled.

## 6. Triggers — Full Inventory, Cross-Checked Against the Upsert-Bug Pattern — VERIFIED, clean

Only three `BEFORE INSERT`-only triggers exist with count/limit `RAISE` logic (`enforce_enterprise_limit`, `enforce_location_limit`, `enforce_user_limit`) — **all already patched in migration 054** (the "does this id already exist?" early-return fix, see [[billing-gates-free-tier]] memory for full history).

Two other `BEFORE INSERT OR UPDATE` triggers also touch `app_users`/`organizations` (`enforce_owner_active`, `enforce_paid_branding`) — both reviewed and **safe**: they silently coerce values (`NEW.is_active := TRUE`, `NEW.logo_url := NULL`) rather than `RAISE`, and both explicitly cover INSERT *and* UPDATE, so there's no insert-vs-upsert ambiguity. No other instance of the migration-052-class bug found. (`trg_partner_override_commission`, `trg_partner_auto_commission`, referral-code generators are unrelated — not limit/count-based.)

## 7. Indexes / Foreign Keys — SUSPECTED performance gap

Diffing FK columns against indexed leading-columns surfaces **~20 FK columns with no supporting index**, concentrated in per-record tables: `organization_id`/`enterprise_instance_id` on `animal_events`, `animal_records`, `animal_weight_entries`, `batch_closeouts`, `fish_stocking_records`, `litter_condition_logs`, `placement_records`, `post_harvest_records`, `soil_test_records`, `thinning_records`, `usage_logs`, plus a few one-off FKs (`machines.assigned_location_id`, `purchase_order_items.purchase_order_id`, `receipts.linked_invoice_id`).

These are exactly the columns RLS policies filter on for every row scanned.

**Caveat:** this check only confirms absence as the *first* column of an index — a composite index with the FK as a later key wasn't ruled out, so treat as **SUSPECTED** pending an `EXPLAIN ANALYZE` on a representative query per table. Risk grows with data volume (daily-record tables accumulate indefinitely); likely fine at current scale, worth fixing before these tables grow large. Cross-reference: performance-audit.md §4 (RLS policy performance) covers the same chain from the query-cost angle.

**Suggested fix:** add btree indexes on the flagged FK columns. Low-risk, additive, no application code change required. Owner: database. Validation: `EXPLAIN ANALYZE` before/after on a representative report query.

## 8. `SECURITY DEFINER` / `search_path` Hygiene — VERIFIED, clean

Live check (`pg_proc.proconfig`) of all 24 current `SECURITY DEFINER` functions: **100% have `search_path` explicitly set** (either `public` or `""`). The four consecutive "fix_security_warnings" migrations (029–032) evidently remediated this historically-known Postgres privilege-escalation footgun. No gap found today.

## 9. Sync Engine — Data Integrity (Area F) — VERIFIED, mostly sound, one High finding

Full read of `sync-engine.ts` (905 lines) and `conflict-resolver.ts`.

### Push / pull / merge / dependency mechanics — VERIFIED, well-engineered

- **Push**: chunked upserts (`PUSH_CHUNK_SIZE=100`), `count:'exact'` to detect silent 0-row drops (an RLS-filtered UPDATE-arm no-op affects 0 rows but returns no error — without this check such records were previously wrongly marked "synced" while never existing server-side), falls back to per-record isolation (`_pushChunkIndividually`) on any chunk-level failure so one bad row can't jam the whole table.
- **Pull**: cursor-based on `server_updated_at` with graceful fallback to `updated_at` if a table lacks the column, `.gte` plus a secondary `.order('id')` for stable pagination at cursor-timestamp ties — correctly defends against the classic "same-timestamp boundary drops a row" bug class.
- **3-way merge**: field-level merge against a stored "last-synced base" snapshot. A field changed only remotely takes remote; changed only locally keeps local; changed on **both** sides to different values is flagged as a genuine conflict and surfaced to the user with a real resolution UI (`SyncStatusPage.tsx:260-299`, local-vs-server value with "Keep Mine"/"Keep Server" per field) — correctly designed, not a dead-end data trap.
- **Dependency ordering** (`PARENT_FK_MAP` + `SYNC_ORDER`): sampled every explicit parent-child pair (farmLocations→infrastructures→enterpriseInstances→daily records; purchaseOrders→Items; invoices→Items/Payments) against `SYNC_ORDER` position — all parents precede children. A child whose parent isn't yet `synced` locally is **deferred, not quarantined**, so a half-landed chain never produces an orphaned server row. VERIFIED (sampled across several chains, not all ~56 tables exhaustively cross-checked).

### Concurrency — VERIFIED, one real gap (Low/Medium)

- Same-tab double-sync: an in-memory `_running` boolean prevents re-entry.
- Cross-tab: Web Locks API (`navigator.locks`, `ifAvailable:true`) — only one tab syncs at a time, others no-op, with a documented rationale (avoids two tabs fighting over supabase-js's shared auth lock).
- **SUSPECTED, Low/Medium:** if `navigator.locks` is unavailable (older Safari <15.4, some WebViews), the code falls through to calling `_fullSyncInner()` directly with **no cross-tab coordination at all** — the `_running` flag is per-tab only. Two tabs on such a browser could genuinely race. Given this app targets rural/low-end-device farm users, this isn't a purely theoretical edge case. **Suggested fix:** a `BroadcastChannel` or `localStorage`-based fallback mutex for browsers without Web Locks. Owner: frontend/sync. No dependency.

### Transaction boundaries — VERIFIED, safe by design

Each table's push chunk is one SQL upsert statement (atomic per chunk at the Postgres level), but there is **no cross-table transaction** — pushing a farm_location and its child infrastructure are two independent commits. This is safe specifically because of the parent-gating in the previous section: a child is never pushed until its parent is confirmed `synced`, so the server is never left holding an orphaned child row from a partial cross-table failure.

### Duplicate financial/inventory events — VERIFIED, idempotent by design

Record ids are client-minted (`crypto.randomUUID()`) once, upfront, before any server contact, and every push/retry re-upserts the **same** id (`onConflict:'id'`). A network-timeout-after-actual-success followed by a client retry re-upserts the same row — no duplicate. The only way a true duplicate financial/inventory event could occur is a **UI-level double-submit** creating two separate local rows with two different ids for one real-world event — outside this file's scope. **NOT TESTED:** recommend checking submit-button disable-while-pending state on `financials/forms` and `inventory/forms` entry forms specifically.

### HIGH — Phantom-org creation is a reproducible code-level bug, not a one-off

**Already observed once in production this session** (Ampaire Egidius's account — a duplicate "My Farm Farm" farm_location had to be manually removed via the Sync Status UI). This audit traced the **root cause**, confirming it is expected to recur for other users, not a one-off anomaly.

**File:** `src/core/database/seed.ts:282-337` (`seedInitialData`) creates a farm_location named `` `${orgName} Farm` `` — with the fallback default `orgName: 'My Farm'`, this produces exactly **"My Farm Farm"**, matching what was observed live.

**Trigger condition — `resolveOwnerProfile` (`src/stores/auth-store.ts`, ~lines 130-158):** it calls `await syncEngine.pullChanges()` and **discards its return value** (an array of per-table `failedTables`), then immediately re-checks `loadAppUser()`; if still null, it concludes "genuinely new owner" and seeds a brand-new org. But `pullChanges()` catches per-table failures internally and does **not** throw for them — each table's pull is wrapped in its own try/catch that pushes to `failedTables` rather than rethrowing (`sync-engine.ts:330-347`). So if specifically the `appUsers` table's pull fails transiently (one table among ~56 in `SYNC_ORDER`, e.g. a mobile network blip mid-pull) while the rest of the pull completes normally, `resolveOwnerProfile` has **no way to distinguish** "I couldn't check" from "the server confirmed you have no profile" — it falls through to `seedInitialData` and silently creates a duplicate phantom org for an owner who already has real data on the server.

**Why this matters beyond the one observed instance:** this fires on **any fresh device/browser session** (new phone, reinstalled PWA, cleared site data, or simply the first app load after signup) combined with a transient network hiccup during the `appUsers` pull specifically — and this app's own welcome-email copy explicitly expects "spotty signal in the field" as normal usage for its user base.

**Suggested fix:** `resolveOwnerProfile` should inspect `pullChanges()`'s return value and treat a failure that includes `'appUsers'` (or `'organizations'`/`'farmLocations'`) as **inconclusive**, not as confirmation of "no profile" — defer/retry rather than seeding, or at minimum require two consecutive clean pulls before seeding a new org. Owner: frontend/auth. No dependency. **Validation plan:** unit test forcing `_pullTable('appUsers')` to throw/fail and asserting `seedInitialData` is NOT called; manual test on a throttled/offline-toggled connection.

### Sync-engine query pattern — VERIFIED, no server-side N+1

All server-bound reads/writes are batched (`PUSH_CHUNK_SIZE`-chunked `.upsert()`, single `.select()` pulls per table) — no per-record remote round-trips found. The per-record loops that do exist are against the **local** Dexie/IndexedDB store, not the server — real but low-severity client-side overhead at very large pending-queue sizes, not a database load concern.

## 10. Summary Table

| # | Finding | Severity | Status |
|---|---|---|---|
| 1 | Anonymous enumeration of `team_invites` (PII + live invite codes) | **Critical** | VERIFIED (reproduced) |
| 2 | Phantom-org creation root cause (pull-failure ambiguity) | **High** | VERIFIED (reproducible, one instance already observed) |
| 3 | Duplicate redundant anon SELECT policies on `team_invites` | Low (hygiene) | VERIFIED |
| 4 | `organizations` INSERT has no rate limit | Low | VERIFIED |
| 5 | Missing indexes on ~20 FK columns used in RLS | Medium | SUSPECTED |
| 6 | Web Locks fallback gap (no cross-tab mutex on older browsers) | Low/Medium | SUSPECTED |
| 7 | Full per-table tenant-isolation re-derivation beyond spot-check | — | NOT TESTED |
| 8 | RLS enabled on all tables | — | VERIFIED clean |
| 9 | `SECURITY DEFINER` search_path hygiene | — | VERIFIED clean |
| 10 | Trigger upsert-bug class, beyond the 3 already fixed | — | VERIFIED clean |
| 11 | Sync-engine server-side N+1 | — | VERIFIED clean |
| 12 | Sync concurrency (same-tab, Web-Locks-capable cross-tab) | — | VERIFIED clean |
| 13 | Cross-table transaction boundaries | — | VERIFIED safe by design |
| 14 | Duplicate financial/inventory events via retry | — | VERIFIED clean (idempotent) |
