import { useAuthStore } from '../../../stores/auth-store'
import { supabase } from '../../config/supabase'

/**
 * Server-side audit log for admin-initiated mutations (Postgres, via the
 * main supabase client) — distinct from useAuditLog (Dexie/IndexedDB,
 * per-device, scoped to farm-record sync). Admin pages never touch Dexie,
 * so that hook doesn't apply here.
 */
export function useAdminAuditLog() {
  const user = useAuthStore(s => s.user)

  const logAdminAction = async (
    tableName: string,
    recordId: string | null,
    action: string,
    summary: string,
    changes?: Record<string, unknown>,
  ) => {
    if (!user) return
    await supabase.from('admin_audit_log').insert({
      admin_user_id: user.id,
      admin_email: user.email ?? null,
      action,
      table_name: tableName,
      record_id: recordId,
      summary,
      changes: changes ?? null,
    })
  }

  return { logAdminAction }
}
