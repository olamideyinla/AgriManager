-- ── Migration 049: track when a stuck user was notified ─────────────────────────
-- /admin/users shows "Sync health · N need attention" from sync_health, but had
-- no way to record that support already emailed someone about it (used first for
-- the enterprise_instances RLS self-reference fix — see migration 048). Adds a
-- notified_at column the client beacon write never touches (so it survives the
-- user's own next sync-health upsert) plus an admin-gated RPC to set it after
-- send-notice succeeds. Safe to run / re-run.

alter table public.sync_health
  add column if not exists notified_at timestamptz;

create or replace function public.admin_mark_sync_health_notified(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.sync_health
  set notified_at = now()
  where user_id = p_user_id
    and auth.email() = 'olamide.eyinla@gmail.com';
$$;

grant execute on function public.admin_mark_sync_health_notified(uuid) to authenticated;

-- Replace admin_list_sync_health to also return notified_at (column set changed,
-- so the old signature must be dropped first).
drop function if exists public.admin_list_sync_health();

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
  notified_at         timestamptz,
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
    sh.notified_at,
    sh.updated_at
  from public.sync_health sh
  join auth.users u              on u.id = sh.user_id
  left join public.organizations o on o.id = sh.organization_id
  where auth.email() = 'olamide.eyinla@gmail.com'
  order by sh.problem_count desc, sh.pending_count desc, sh.last_sync_at desc nulls last;
$$;

grant execute on function public.admin_list_sync_health() to authenticated;
