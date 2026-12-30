-- ── Migration 051: close the $0 self-upgrade hole on subscriptions ─────────────
-- subscription_insert/subscription_update only checked organization_id, not
-- role, and nothing validated that a real Paystack payment happened. Any
-- authenticated org member (even a 'worker') could upsert their own org's row
-- directly via the Supabase client and set tier='x' for free. Verified live
-- (impersonated SQL): with only these two policies, that write succeeds.
--
-- Fix: drop the client-writable policies entirely. The service-role client
-- (used by the new verify-subscription-payment Edge Function, which checks
-- Paystack's own verify API before writing) bypasses RLS by default and is
-- now the ONLY way a subscription row gets created or changed. Read access
-- for org members is untouched (subscription_select stays).
-- Apply via the Supabase dashboard SQL editor.

drop policy if exists "subscription_insert" on public.subscriptions;
drop policy if exists "subscription_update" on public.subscriptions;
