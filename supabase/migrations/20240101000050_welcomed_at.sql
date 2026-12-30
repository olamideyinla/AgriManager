-- ── Migration 050: welcomed_at — one-time welcome-email flag ───────────────────
-- Backs the new send-welcome-email Edge Function: a nullable timestamp,
-- managed entirely server-side (via the function's service-role client), so
-- a self-triggered welcome-email call is naturally idempotent — the function
-- no-ops once this is set. The client never reads or writes this column; it
-- just rides along harmlessly in the normal app_users sync payload. Safe to
-- run / re-run.

alter table public.app_users
  add column if not exists welcomed_at timestamptz;
