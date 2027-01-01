import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Wheat } from 'lucide-react'
import { useAuthStore } from '../../stores/auth-store'
import { supabase } from '../../core/config/supabase'
import type { UserRole } from '../../shared/types'

function LoadingScreen() {
  return (
    <div className="flex h-dvh items-center justify-center bg-primary-700">
      <div className="text-center">
        <Wheat size={48} className="mx-auto mb-3 text-accent animate-pulse" />
        <p className="text-sm text-primary-200">Loading…</p>
      </div>
    </div>
  )
}

interface ProtectedRouteProps {
  children: React.ReactNode
  /** If provided, only users with one of these roles can access the route. Others are redirected to /dashboard. */
  allowedRoles?: UserRole[]
}

function homeForRole(role: UserRole | undefined): string {
  return role === 'worker' ? '/worker/tasks' : '/dashboard'
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const isLoading = useAuthStore(s => s.isLoading)
  const appUser = useAuthStore(s => s.appUser)

  if (isLoading) return <LoadingScreen />
  if (!isAuthenticated) return <Navigate to="/auth/welcome" replace />
  if (allowedRoles && appUser && !allowedRoles.includes(appUser.role)) {
    return <Navigate to={homeForRole(appUser.role)} replace />
  }
  return <>{children}</>
}

export function GuestRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const hasInitialized  = useAuthStore(s => s.hasInitialized)
  const appUser = useAuthStore(s => s.appUser)

  // Use hasInitialized (not isLoading) so that auth operations such as acceptInvite —
  // which temporarily set isLoading:true — do NOT unmount the guest page and reset its state.
  if (!hasInitialized) return <LoadingScreen />
  if (isAuthenticated) return <Navigate to={homeForRole(appUser?.role)} replace />
  return <>{children}</>
}

/** True/false once resolved; null while the admin_users lookup is in flight. */
function useIsAdmin(userId: string | undefined): boolean | null {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase.rpc('is_admin', { uid: userId }).then(({ data }) => {
      if (!cancelled) setIsAdmin(data === true)
    })
    return () => { cancelled = true }
  }, [userId])

  return userId ? isAdmin : false
}

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const isLoading = useAuthStore(s => s.isLoading)
  const appUser = useAuthStore(s => s.appUser)
  const user = useAuthStore(s => s.user)
  const isAdmin = useIsAdmin(user?.id)

  if (isLoading || (isAuthenticated && isAdmin === null)) return <LoadingScreen />
  if (!isAuthenticated) return <Navigate to="/auth/welcome" replace />
  if (!isAdmin) return <Navigate to={homeForRole(appUser?.role)} replace />
  return <>{children}</>
}
