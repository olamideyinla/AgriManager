-- ── Migration 056: throttle table for the public worker-auth endpoint ──────────
-- worker-auth (supabase/functions/worker-auth) is necessarily public
-- (verify_jwt:false) — a worker has no session yet, that's the whole point —
-- and an invite code doubles as that worker's account password. Unlike
-- request-password-reset's recovery link (which Supabase's own /recover
-- limiter never covers either, see password_reset_throttle), this endpoint
-- had NO throttle of any kind: an attacker who already knows (or harvested,
-- e.g. via the team_invites enumeration bug fixed in migration 055) a
-- worker's phone number could brute-force the 6-character invite-code
-- password with no cooldown at all. See docs/audits/security-audit.md
-- (worker-auth finding) and docs/audits/remediation-plan.md item 4.
--
-- One row per normalized phone number. fail_count resets to 0 on any
-- successful sign-in/creation; a short exponential lockout kicks in once
-- fail_count reaches the threshold, same spirit as password_reset_throttle
-- but with escalating backoff instead of a flat cooldown, since this guards
-- an actual password rather than a single-use link.
create table if not exists public.worker_auth_throttle (
  phone            text primary key,
  fail_count       integer not null default 0,
  last_attempt_at  timestamptz not null default now()
);

alter table public.worker_auth_throttle enable row level security;
-- No policies: service-role only (same reasoning as password_reset_throttle) -
-- this table must never be readable/writable via PostgREST/anon/authenticated.
