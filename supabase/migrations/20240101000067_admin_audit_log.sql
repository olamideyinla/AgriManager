-- ── Migration 067: Admin audit log ──────────────────────────────────────────
-- Tracks admin-initiated mutations across the partner program (approvals,
-- status changes, payouts marked paid, etc.). This is separate from the
-- existing client-side db.auditLog (Dexie/IndexedDB, per-device, scoped to
-- farm-record mutations synced through the main app's sync engine) — admin
-- pages talk directly to Postgres via the main supabase client and never
-- touch Dexie, so that system doesn't apply here. Append-only by
-- construction: no UPDATE/DELETE policy at all.

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_email   text,
  action        text NOT NULL,
  table_name    text NOT NULL,
  record_id     uuid,
  summary       text NOT NULL,
  changes       jsonb,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_log_table_idx   ON public.admin_audit_log(table_name);
CREATE INDEX IF NOT EXISTS admin_audit_log_created_idx ON public.admin_audit_log(created_at);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_audit_log_select" ON public.admin_audit_log;
CREATE POLICY "admin_audit_log_select" ON public.admin_audit_log
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "admin_audit_log_insert" ON public.admin_audit_log;
CREATE POLICY "admin_audit_log_insert" ON public.admin_audit_log
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());
