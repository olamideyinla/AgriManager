-- Farm branding (organizations.logo_url) is a Pro feature. Enforce it server-side
-- so free-tier orgs never persist a logo image — saving DB storage + sync
-- bandwidth — even if a client bypasses the UI gate.
--
-- Soft enforcement: the trigger strips the value (sets NULL) instead of raising,
-- so it never aborts the organization row's sync. SECURITY DEFINER so it can read
-- subscriptions regardless of RLS.

create or replace function public.enforce_paid_branding()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.logo_url is not null then
    if not exists (
      select 1 from public.subscriptions s
      where s.organization_id = new.id
        and s.tier in ('pro', 'x')
        and (s.status = 'active' or s.expires_at is null or s.expires_at >= now())
    ) then
      new.logo_url := null;   -- free tier: do not store branding
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_paid_branding on public.organizations;
create trigger trg_enforce_paid_branding
  before insert or update on public.organizations
  for each row execute function public.enforce_paid_branding();
