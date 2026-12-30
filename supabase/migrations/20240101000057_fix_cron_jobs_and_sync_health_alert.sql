-- ── Migration 057: fix the pg_cron foundation + add sync-health alerting ───────
-- Migration 041 scheduled two cron jobs (hourly-alert-check, weekly-farm-report)
-- but they never actually ran: pg_cron/pg_net were never actually installed on
-- this project (confirmed live: `select * from pg_extension` had no row for
-- either), and the jobs' bodies read current_setting('app.supabase_url') /
-- ('app.service_role_key'), which were never set either (ALTER DATABASE ... SET
-- requires a privilege this project's migration role doesn't have - confirmed
-- live, it raises 42501 permission denied). The `exception when others` wrapper
-- in migration 041 silently swallowed whatever error happened, so this went
-- unnoticed. See docs/audits/operational-readiness.md §4/§6.
--
-- Fix: use supabase_vault (already available on this project) to store the
-- service-role key instead of a custom GUC — Supabase's own recommended
-- pattern for exactly this, and it doesn't require ALTER DATABASE SET. The
-- Supabase URL isn't secret (it's in the public client bundle already), so
-- it's inlined directly rather than also vaulted.
--
-- Also adds a new daily job calling admin-sync-health-alert, which emails the
-- admin a summary whenever any account's sync_health shows problem_count > 0 -
-- see docs/audits/remediation-plan.md item 9. Both alert-check and
-- weekly-report are being deployed alongside this migration (they previously
-- existed only in source, unreachable - see system-architecture.md §3).
--
-- PREREQUISITE, done once out-of-band (NOT in this file - never commit a real
-- secret to a migration): a vault secret named 'service_role_key' must exist,
-- holding the project's actual service-role key -
--   select vault.create_secret('<the real key>', 'service_role_key', '...');
-- - run once via the SQL editor / CLI with the real value. Already done for
-- this project as of this migration; if ever restoring to a fresh project,
-- redo this step before/after applying migrations.

do $do$
begin
  begin
    create extension if not exists pg_cron;
    create extension if not exists pg_net;
    create extension if not exists supabase_vault;
  exception when others then
    raise notice 'pg_cron/pg_net/supabase_vault unavailable (%); skipping cron setup', sqlerrm;
    return;
  end;

  perform cron.schedule('weekly-farm-report', '0 6 * * 1', $job$
    select net.http_post(
      url     := 'https://fixcmlmzcwndxscptqff.supabase.co/functions/v1/weekly-report',
      headers := jsonb_build_object(
                   'Content-Type',  'application/json',
                   'Authorization', 'Bearer ' || (
                     select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'
                   )
                 ),
      body    := '{}'::jsonb
    );
  $job$);

  perform cron.schedule('hourly-alert-check', '5 * * * *', $job$
    select net.http_post(
      url     := 'https://fixcmlmzcwndxscptqff.supabase.co/functions/v1/alert-check',
      headers := jsonb_build_object(
                   'Content-Type',  'application/json',
                   'Authorization', 'Bearer ' || (
                     select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'
                   )
                 ),
      body    := '{}'::jsonb
    );
  $job$);

  perform cron.schedule('daily-sync-health-alert', '0 7 * * *', $job$
    select net.http_post(
      url     := 'https://fixcmlmzcwndxscptqff.supabase.co/functions/v1/admin-sync-health-alert',
      headers := jsonb_build_object(
                   'Content-Type',  'application/json',
                   'Authorization', 'Bearer ' || (
                     select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'
                   )
                 ),
      body    := '{}'::jsonb
    );
  $job$);
exception when others then
  raise notice 'cron scheduling skipped: %', sqlerrm;
end
$do$;
