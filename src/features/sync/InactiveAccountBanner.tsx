import { AlertTriangle } from 'lucide-react'
import { useAuthStore } from '../../stores/auth-store'

/**
 * Surfaces a deactivated account clearly instead of letting it masquerade as a
 * generic `42501`. `get_user_role()` filters on `app_users.is_active`, so an
 * inactive user is rejected by every role-gated RLS write policy — which otherwise
 * shows up only as opaque "row-level security" sync errors with no explanation.
 *
 * Owners are structurally guaranteed active (migration 047), so this only ever
 * applies to a member an owner has deliberately deactivated — who should be told
 * why their changes won't save, not left guessing.
 */
export function InactiveAccountBanner() {
  const isActive = useAuthStore((s) => s.appUser?.isActive)
  // Only when we have a profile AND it's explicitly inactive (not merely loading).
  if (isActive !== false) return null

  return (
    <div className="bg-red-600 text-white px-4 py-2 flex items-center gap-2 text-sm font-medium">
      <AlertTriangle size={16} className="shrink-0" />
      <span>Your account is inactive, so changes can’t be saved to the server. Ask your farm owner to reactivate it.</span>
    </div>
  )
}
