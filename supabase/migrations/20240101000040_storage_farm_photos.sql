-- Captures the `farm-photos` storage bucket + its RLS policies that were created
-- out-of-band in the dashboard (see supabase/README.md), so a fresh environment
-- is fully reproducible. Idempotent.
--
-- Path convention: farm-photos/{organizationId}/{filename} — members may only
-- touch files under their own organization's folder.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'farm-photos', 'farm-photos', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Upload
drop policy if exists "org members can upload farm photos" on storage.objects;
create policy "org members can upload farm photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'farm-photos'
    and (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

-- Read
drop policy if exists "org members can read farm photos" on storage.objects;
create policy "org members can read farm photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'farm-photos'
    and (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

-- Update
drop policy if exists "org members can update farm photos" on storage.objects;
create policy "org members can update farm photos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'farm-photos'
    and (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

-- Delete
drop policy if exists "org members can delete farm photos" on storage.objects;
create policy "org members can delete farm photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'farm-photos'
    and (storage.foldername(name))[1] = public.get_user_org_id()::text
  );
