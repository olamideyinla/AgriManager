# AgriManagerX — Synchronisation & Data-Integrity Root-Cause Audit

**Status:** Phase 1 deliverable (investigation + root causes). Implementation is phased; see §7.
**Scope:** offline-first sync between devices for one org/farm; "file uploads"; deletions; conflicts.
**Method:** direct code inspection (not from memory). Primary files read:
`src/core/sync/{sync-engine,phantom-org-heal,conflict-resolver,table-config,sync-triggers}.ts`,
`src/sw.ts`, `src/stores/auth-store.ts`, `src/features/sync/SyncStatusPage.tsx`, schema/migrations,
and a repo-wide scan for storage/upload/tombstone usage.

---

## 1. Current architecture (as built)

- **Frontend:** React + Vite PWA. State via Zustand stores; local DB via **Dexie/IndexedDB**.
- **Backend:** Supabase (Postgres + RLS + auth). No custom API tier — the client talks to PostgREST directly.
- **Local persistence:** every synced entity lives in a Dexie table carrying a client-only
  `syncStatus` field (`pending | synced | error | conflict`). There is **no separate operation
  queue** — the pending-row flag *is* the queue.
- **Sync engine** (`sync-engine.ts`): `fullSync()` → `pushChanges()` then `pullChanges()`, ordered by
  `SYNC_ORDER` (parents before children). Guarded by a cross-tab **Web-Lock mutex** and an in-process
  `_running` flag.
- **Push:** chunked `upsert(onConflict:'id', count:'exact')`. Idempotent by client-minted UUID.
  Permanent failures are isolated per-row and **quarantined** into `db.syncProblems` (dead-letter),
  surfaced on `/sync` as "Needs attention". Includes orphan-FK repair, id-collision re-mint, and
  parent-not-yet-synced deferral.
- **Pull:** per-table `select * where updated_at >= cursor order by updated_at, id` with offset paging;
  cursor stored in `db.syncMeta`.
- **Conflicts** (`conflict-resolver.ts`): timestamp-wins; exact-tie → flag per differing primitive field.
- **Self-heal** (`phantom-org-heal.ts`): `reconcilePhantomOrg` (re-key local data off a phantom org id)
  and `recoverRlsBlockedChain` (re-point units whose infra never reached the server). Run at sign-in and
  (as of PR #61) from the manual **Sync Now / Retry** buttons via `syncEngine.healAndSync()`.
- **Service worker** (`sw.ts`): NetworkFirst for navigations (fresh HTML), **NetworkOnly for Supabase**
  (never cache API), precache for static assets, `skipWaiting` + `clients.claim`, Background Sync tags.
- **Observability:** `sync_health` upsert per sync (counts + last problem, no payloads); `/sync`
  Diagnostics + dead-letter list.

---

## 2. Already hardened (do NOT redo — prior PRs #28–#61)

| Area | Status | Where |
|---|---|---|
| SW no longer caches Supabase responses | ✅ | `sw.ts` NetworkOnly |
| Per-table resilient push/pull (one bad table ≠ total failure) | ✅ | `pushChanges`/`pullChanges` |
| Truthful push — `count:'exact'`, 0-row = failure (no "synced" lie) | ✅ | `_pushTable` |
| Id-collision re-mint + child re-key | ✅ | `_remintAndRetry`, `CHILD_FK_MAP` |
| Parent-before-child deferral (no doomed child 42501) | ✅ | `PARENT_FK_MAP` |
| Cross-tab sync mutex (Web-Lock) + AbortError-as-transient | ✅ | `fullSync` |
| Dead-letter queue + `/sync` Needs-attention UI (retry/remove) | ✅ | `syncProblems`, `SyncStatusPage` |
| Phantom-org self-heal + RLS-blocked-chain recovery | ✅ | `phantom-org-heal.ts` |
| Heal reachable from Sync Now/Retry (not just sign-in) | ✅ | PR #61 `healAndSync` |
| Stable pull paging (`.gte` + order by id) | ✅ (partial — see G2) | `_pullTable` |
| Network-error classification incl. iOS "Load failed" | ✅ | `isNetworkError` |

---

## 3. Invariant scorecard (your Phase-2 rules)

| Rule | Verdict | Note |
|---|---|---|
| 1. Server durability | ✅ | `count:'exact'` proves rows landed before marking synced |
| 2. Local durability | ✅ | Dexie write precedes UI/queue; write-hooks mark pending |
| 3. Cross-device convergence | ⚠️ | Holds EXCEPT under clock skew (G2) and for deletes (G1) |
| 4. No silent data loss | ⚠️ | Creates/edits safe; **deletes and timestamp-loser edits are lost** (G1, G3) |
| 5. No duplicate records | ✅ | UUID + upsert is idempotent; re-mint handles id collisions |
| 6. No false sync status | ✅ | Fixed by truthful push |
| 7. Tenant isolation | ✅ | Enforced server-side by RLS (`get_user_org_id()`), not just client |
| 8. Durable deletions | ❌ | **No tombstones. Deletes do not propagate and reappear on pull** |

---

## 4. Root causes / gaps (new findings)

### G1 — Deletions do not propagate; deleted records reappear  *(Severity: HIGH)*
1. **Failure:** Delete a record on device A → it stays on the server and on device B, and re-appears on A after its next pull.
2. **Root cause:** No tombstone model. Push only sends `syncStatus:'pending'` rows (a deleted row is gone from Dexie, so nothing is sent); pull is upsert-only and re-creates the row locally.
3. **Components:** `sync-engine._pushTable`/`_pullTable`; all Dexie delete call-sites; Postgres schema (no `deleted_at`).
4. **Conditions:** any delete on a multi-device account.
5. **Impact:** violates Rule 8 and Rule 4; "zombie" records; wrong production/financial totals.
6. **Correction:** soft-delete — add `deleted_at timestamptz` to synced tables; local delete = set `deleted_at` + `syncStatus:'pending'`; push includes it; pull applies tombstones (remove locally / keep hidden); reads filter `deleted_at IS NULL`. Purge tombstones after a retention window.
7. **Tests:** delete-propagation A→B; delete-while-offline then reconnect; concurrent edit-vs-delete.

### G2 — Client pull ignores the server's delta-sync protocol; cursors on client-time  *(Severity: HIGH)*
1. **Failure:** a record written by a device whose clock lags gets a client `updated_at` *below* another device's cursor and is **never pulled** → "appears on one device but not the other." This is the most likely driver of the core reported symptom.
2. **Root cause (design drift, now confirmed):** the backend was **purpose-built for correct delta-sync** —
   - every synced table has a trigger-maintained **`server_updated_at`** column (set by the DB on insert/update, *"never trusted from the client payload"* — schema comment),
   - a **`server_updated_at` index** on every table,
   - org-scoped **pull RPCs** `… WHERE organization_id = $1 AND server_updated_at > $2 ORDER BY server_updated_at` and a **push RPC** that returns the new `server_updated_at` cursor (`20240101000003_functions.sql`).
   The client (`_pullTable`) uses **none** of it — it does raw `select * where updated_at >= since`. `updated_at` is a *mix* of client-time (on INSERT) and server-time (the `update_updated_at` trigger overrides on UPDATE), so cursoring on it is unreliable by construction. RC-9 fixed *tie* skipping, not this.
3. **Components:** `_pullTable`, `syncMeta` cursor; (server side already done — just unused).
4. **Conditions:** any device-clock difference (routine on mobile); DST; manual clock changes.
5. **Impact:** silent missing rows on one device → Rule 3 breach.
6. **Correction (small, low-risk — the server is ready):** switch the client pull to the **server cursor**: select/filter/order/advance on `server_updated_at` instead of `updated_at` (or adopt the existing pull RPCs). Indexes already exist. Add a periodic **full-reconciliation** sweep for any legacy divergence.
7. **Tests:** skewed-clock pull convergence; boundary-cursor batch; full-reconciliation repair.

### G3 — Conflict resolution overwrites the older edit wholesale  *(Severity: HIGH for financial/inventory)*
1. **Failure:** two devices edit the same record at different times; newer `updated_at` wins the **entire row**, silently discarding the other device's field changes. Only exact-timestamp ties are flagged.
2. **Root cause:** no last-synced **base version** per record, so the engine can't tell a real field-level conflict from a safe merge (acknowledged in `conflict-resolver.ts` and RC-7).
3. **Components:** `conflict-resolver.ts`, pull merge in `_pullTable`.
4. **Conditions:** concurrent edits with any clock difference (i.e. almost always).
5. **Impact:** violates "never silently overwrite meaningful financial/production/inventory data."
6. **Correction:** store a `base`/last-synced snapshot (or server `version`/ETag) per pending row; on pull, 3-way compare (base vs local vs remote) → auto-merge non-overlapping fields, flag only truly overlapping fields. Prioritise financial/inventory/production tables.
7. **Tests:** non-overlapping concurrent edits auto-merge; overlapping edits flag; stale-base rejection.

### G4 — "File uploads" are base64 blobs inside rows  *(Severity: MED; product decision)*
1. **Failure:** photos (expense receipts, machine/maintenance photos, org logo) are `FileReader`→base64 strings embedded in record columns; a big image bloats the row and can make the record's push fail/slow, quarantining the **whole business record**; no upload progress/state, no integrity check, no cross-device object guarantee beyond the row sync.
2. **Root cause:** there is **no object-storage pipeline** (`supabase.storage` is only in docs). Images ride the normal record sync.
3. **Components:** `MorePage.tsx`, `RecordExpenseForm.tsx`, `AddMachineForm.tsx`, `RecordMaintenanceForm.tsx`.
4. **Conditions:** any photo attach, especially large/high-res on mobile.
5. **Impact:** maps to the reported "uploads get stuck" / "uploaded info doesn't appear"; row-size and payload risks.
6. **Correction (DECIDED → option b, base64 hardening):** keep base64 but harden it — enforce a hard size/dimension cap + compression on **all** photo inputs (reuse `MorePage` logic), and move blobs into a dedicated `attachments` table so a photo failure can't quarantine its parent record. (Option (a), a real Supabase Storage pipeline, was considered and deferred.)
7. **Tests:** per chosen path (upload state machine + interruption/resume/checksum for (a); size-guard + blob-isolation for (b)).

### G5 — No explicit operation log / idempotency keys  *(Severity: LOW-MED; mostly mitigated)*
- The per-row `syncStatus` flag replaces a durable op-queue. Duplicates are already prevented by UUID + `upsert`, and ordering by `SYNC_ORDER`+`PARENT_FK_MAP`. Acceptable for entity CRUD. **Gap:** no idempotency for any true non-idempotent side-effect, and no per-operation audit/replay beyond `syncProblems`. Revisit only if non-idempotent server actions are added (e.g. payments).

### G6 — SW update leaves open tabs on stale JS  *(Severity: MED; UX)*
- `skipWaiting`+`clients.claim` activate the new SW, but an **already-open tab keeps its old JS in memory until reloaded**. This is the most likely cause of the live "desktop still erroring, mobile fine" incident (see §6). Correction: in-app "Update available — reload" prompt driven by `registration.waiting`.

---

## 5. Reframing your Phase 4 (file uploads)

Phase 4 assumes a file-upload subsystem (multipart, resumable, checksums, orphaned-file cleanup,
storage/DB atomicity). **None of that exists** — there is no storage layer at all. So Phase 4 is not a
*repair*; it is either a *new build* (option 4-a) or *descoped* to base64 hardening (option 4-b). This
is the single biggest scope fork in the whole brief and needs a product decision before any code.

---

## 6. The live incident (desktop shows 2× `enterprise_instances · 42501`, mobile clean)

- Diagnostics "exists/infraSync/orgMatch = yes" are all **local** checks; the server still rejects the
  unit's `infrastructure_id` → that infra isn't on the server under this org.
- Mobile cleared (it reloaded/ran the new heal); desktop is the same long-open tab on **stale JS** (G6),
  so its Sync Now never ran the heal.
- **Action:** hard-reload desktop (`Ctrl+Shift+R`) → Sync Now. If still stuck, run the ground-truth SQL
  (server infra/location/enterprise counts) — then it's either "no server infra to re-attach to" or the
  two desktop rows are stale duplicates of records already synced from mobile (safe to Remove).

---

## 7. Prioritised remediation plan

| # | Work | Rule(s) | Severity | Size |
|---|---|---|---|---|
| P2 | ✅ **Pull on `server_updated_at`** (adopt the existing server cursor/RPCs) — PR #62 | 3 | HIGH | S |
| P1 | ✅ **Tombstone deletions** — tombstone queue + server `deleted_at` soft-delete + pull-applies-delete; local deletes stay hard (no read churn) | 8, 4 | HIGH | M |
| P3 | ✅ **Base-version 3-way conflict merge** + pull-before-push (so merges aren't clobbered); timestamp-wins fallback when no base | 4 | HIGH | M-L |
| P4 | ✅ **base64 image hardening** — shared capped `compressImage` on all photo inputs (machine + maintenance were storing full-res). Attachments-table split deferred: capping already removes the row-bloat/quarantine risk | — | MED | S |
| P5 | ✅ **SW "update available" reload prompt** — SW no longer skipWaiting-on-install + registerType `prompt`, so the existing UpdateBanner finally fires | 5-PWA | MED | S |
| P6 | ✅ **Automated lifecycle suite** — stateful fake Supabase + device-snapshot harness drives the real engine across two devices: create/update/delete propagation, no-dup, offline survival, concurrent merge + conflict, large-batch | all | — | L |
| — | G5 op-log/idempotency | 5 | LOW | defer |

Each P-item ships as its own PR with tests and a safe, additive migration (no IndexedDB wipe, no
destructive schema change) per Phase 9.

---

## 7a. Program complete — acceptance criteria

All six remediation phases shipped (P1–P6). Status against the acceptance criteria:

| Criterion | Status | Shipped by |
|---|---|---|
| Record created on one device reaches another | ✅ | P2 cursor + P6 test |
| Updates propagate both directions | ✅ | P2/P3 + P6 test |
| Offline changes survive refresh/restart | ✅ | durable Dexie queue (pre-existing) + P6 offline test |
| Repeated requests don't duplicate | ✅ | UUID + upsert + P6 no-dup test |
| Concurrent edits handled safely | ✅ | P3 3-way merge + P6 end-to-end test |
| Deleted records don't reappear | ✅ | P1 tombstones + P6 delete-propagation test |
| Failed ops recoverable | ✅ | dead-letter `/sync` + heal (pre-existing) |
| Partial uploads never "complete" falsely | ✅ (N/A storage) | truthful push; photos now capped (P4) |
| Files retrievable on another device | ✅ | photos ride the (now-capped) row sync |
| Sync status accurate | ✅ | truthful push + pill (pre-existing) |
| No silent data loss | ✅ | P1 + P3 |
| Critical automated tests pass | ✅ | 399 green incl. P6 lifecycle suite |
| Existing functionality intact | ✅ | full regression suite green |

**Remaining optional/known gaps:** attachments-table isolation (deferred — capping removed the need, §4 G4); duplicate-infrastructure cleanup (phantom-era leftovers, cosmetic); a periodic full-reconciliation sweep (nice-to-have beyond the server cursor).

## 7b. Inactive-account → 42501 (the `enterprise_instances` incident, PR #69 + #70)

The long-standing Flock 1/2 `42501`s on the real account were **not** a sync bug.
Root cause: the owner's `app_users.is_active = false`. `get_user_role()` filters
`AND is_active = TRUE`, so it returned null, and every **role-gated** RLS write
policy rejected the user. Only the two un-synced flocks showed it (everything else
had synced earlier, while active).

- **Fix (permanent):** migration `047` — a trigger that coerces an owner's
  `is_active` back to TRUE from any source (+ repairs existing). Owners can never be
  inactive again. RLS unchanged; members can still be deactivated.
- **§8 audit:** `get_user_role()` gates **~25+ write-policy clauses across nearly all
  tables** — so an inactive account is broadly, opaquely blocked, not just on
  enterprises. Residual exposure is a *deliberately* deactivated member.
- **§4 diagnostics (PR #70):** `InactiveAccountBanner` surfaces a deactivated account
  in plain language instead of a raw `42501`; the dashboard **Sync pill** now shows
  "N need attention" (red) instead of "All synced" whenever quarantined records
  exist, so the UI can't imply full success while failures remain.
- **Debug lesson:** a `42501` that hits role-gated tables while org-gated tables sync
  ⇒ suspect `get_user_role()`/`is_active`, not the sync engine.

## 8. Honest limitations

- True background upload/sync after full browser close is **not guaranteed** by browsers; the honest
  model is foreground-drain + Background Sync best-effort (iOS has none).
- Without server-authoritative time or a change-sequence, some skew-edge divergence can only be caught
  by the periodic full-reconciliation sweep, not prevented.
- Full field-level merge is bounded by what base-version tracking we add in P3.
