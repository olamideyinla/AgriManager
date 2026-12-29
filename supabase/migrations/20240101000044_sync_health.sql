-- ── Migration 044: client sync-health reporting ─────────────────────────────────
-- Offline-first means records that fail to sync stay on the user's device — the
-- server never sees them, so an admin can't tell who is stuck. This adds a tiny
-- per-user "health beacon": the client upserts its own row after each sync with
-- counts + the last problem (metadata only — NO record contents). An admin-only
-- SECURITY DEFINER function exposes the whole table so support can reach out.
-- Safe to run / re-run.

create table if not exists public.sync_health (
  user_id             uuid        primary key references auth.users (id) on delete cascade,
  organization_id     uuid,
  full_name           text,
  last_sync_at        timestamptz,
  pending_count       integer     not null default 0,
  problem_count       integer     not null default 0,
  last_problem_reason text,
  last_problem_table  text,
  updated_at          timestamptz not null default now()
);
comment on table public.sync_health is 'Per-user sync beacon (counts + last error metadata). Written by the client, read by admins via admin_list_sync_health().';

alter table public.sync_health enable row level security;

-- A user may only read/write their OWN beacon.
drop policy if exists "sync_health_self" on public.sync_health;
create policy "sync_health_self" on public.sync_health
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Admin view of every beacon (bypasses RLS via SECURITY DEFINER; gated to admin).
create or replace function public.admin_list_sync_health()
returns table (
  user_id             uuid,
  email               text,
  full_name           text,
  organization_name   text,
  last_sync_at        timestamptz,
  pending_count       integer,
  problem_count       integer,
  last_problem_reason text,
  last_problem_table  text,
  updated_at          timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    sh.user_id,
    u.email::text,
    coalesce(sh.full_name, u.raw_user_meta_data->>'full_name') as full_name,
    o.name                                                     as organization_name,
    sh.last_sync_at,
    sh.pending_count,
    sh.problem_count,
    sh.last_problem_reason,
    sh.last_problem_table,
    sh.updated_at
  from public.sync_health sh
  join auth.users u              on u.id = sh.user_id
  left join public.organizations o on o.id = sh.organization_id
  where auth.email() = 'olamide.eyinla@gmail.com'
  order by sh.problem_count desc, sh.pending_count desc, sh.last_sync_at desc nulls last;
$$;

grant execute on function public.admin_list_sync_health() to authenticated;
