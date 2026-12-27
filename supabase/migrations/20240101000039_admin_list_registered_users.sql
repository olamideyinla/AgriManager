-- ── Migration 037: Admin view of ALL registered users ────────────────────────
-- The admin page previously read public.app_users directly, but that table only
-- holds users whose profile synced to the server. Signups live in auth.users
-- (every registration), and many never got an app_users row — so the admin saw
-- far fewer users than had actually registered.
--
-- auth.users is not exposed to the client (it lives in the `auth` schema), so
-- this SECURITY DEFINER function returns every registered account left-joined to
-- its profile + organization, gated to the admin email. Safe to run/re-run.

create or replace function public.admin_list_registered_users()
returns table (
  id                uuid,
  email             text,
  phone             text,
  full_name         text,
  created_at        timestamptz,
  last_sign_in_at   timestamptz,
  has_profile       boolean,
  role              text,
  is_active         boolean,
  organization_id   uuid,
  organization_name text,
  country           text,
  enterprises_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    u.id,
    u.email::text,
    coalesce(a.phone, u.phone::text)                             as phone,
    coalesce(a.full_name, u.raw_user_meta_data->>'full_name')    as full_name,
    u.created_at,
    u.last_sign_in_at,
    (a.id is not null)                                           as has_profile,
    a.role::text,
    a.is_active,
    a.organization_id,
    o.name                                                      as organization_name,
    o.country,
    -- Depth-of-use signal: how many enterprises the org has set up on the server.
    coalesce((
      select count(*)::integer
      from public.enterprise_instances ei
      join public.infrastructures inf on inf.id  = ei.infrastructure_id
      join public.farm_locations fl   on fl.id   = inf.farm_location_id
      where fl.organization_id = a.organization_id
    ), 0)                                                       as enterprises_count
  from auth.users u
  left join public.app_users a      on a.id = u.id
  left join public.organizations o  on o.id = a.organization_id
  where auth.email() = 'olamide.eyinla@gmail.com'
  order by u.created_at desc;
$$;

grant execute on function public.admin_list_registered_users() to authenticated;
