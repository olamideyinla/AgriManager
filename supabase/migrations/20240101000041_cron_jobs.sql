-- Captures the pg_cron schedules created out-of-band (see supabase/README.md):
--   • weekly-farm-report — Mondays 06:00 UTC  → /functions/v1/weekly-report
--   • hourly-alert-check  — every hour at :05  → /functions/v1/alert-check
--
-- Notes:
--  * No secrets in the repo: the jobs read current_setting('app.supabase_url')
--    and current_setting('app.service_role_key'), which are set per-environment
--    (ALTER DATABASE ... SET app.* = ...). On prod these are already configured.
--  * Wrapped defensively so an environment without pg_cron / pg_net (e.g. a
--    preview branch) still applies the migration cleanly.
--  * Idempotent: cron.schedule() upserts by job name.

do $do$
begin
  begin
    create extension if not exists pg_cron;
    create extension if not exists pg_net;
  exception when others then
    raise notice 'pg_cron/pg_net unavailable (%); skipping cron setup', sqlerrm;
    return;
  end;

  perform cron.schedule('weekly-farm-report', '0 6 * * 1', $job$
    select net.http_post(
      url     := current_setting('app.supabase_url') || '/functions/v1/weekly-report',
      headers := jsonb_build_object(
                   'Content-Type',  'application/json',
                   'Authorization', 'Bearer ' || current_setting('app.service_role_key')
                 ),
      body    := '{}'::jsonb
    );
  $job$);

  perform cron.schedule('hourly-alert-check', '5 * * * *', $job$
    select net.http_post(
      url     := current_setting('app.supabase_url') || '/functions/v1/alert-check',
      headers := jsonb_build_object(
                   'Content-Type',  'application/json',
                   'Authorization', 'Bearer ' || current_setting('app.service_role_key')
                 ),
      body    := '{}'::jsonb
    );
  $job$);
exception when others then
  raise notice 'cron scheduling skipped: %', sqlerrm;
end
$do$;
