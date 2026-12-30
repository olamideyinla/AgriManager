-- ── Migration 053: throttle table for the custom password-reset sender ─────────
-- request-password-reset (new Edge Function) must be callable with no auth -
-- the whole point is a user who's locked out of their account. Supabase's own
-- /auth/v1/recover has built-in per-email rate limiting; admin.generateLink()
-- (used instead, so we can send our own branded email rather than Supabase's
-- generic one) does NOT go through that same limiter. This table is the
-- substitute: one row per email, checked/updated before each send.
create table if not exists public.password_reset_throttle (
  email              text primary key,
  last_requested_at  timestamptz not null default now()
);

alter table public.password_reset_throttle enable row level security;
-- No policies: no one gets table access via PostgREST/RLS at all (not even
-- read) - only the service-role client (this table's sole purpose) touches it,
-- and service-role bypasses RLS by default.
