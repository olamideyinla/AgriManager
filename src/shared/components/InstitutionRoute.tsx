import { useEffect, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { Wheat } from 'lucide-react'
import { useInstitutionStore } from '../../stores/institution-store'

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

export function InstitutionRoute({ children }: { children: ReactNode }) {
  const initialize     = useInstitutionStore(s => s.initialize)
  const isLoading      = useInstitutionStore(s => s.isLoading)
  const membership      = useInstitutionStore(s => s.membership)
  const hasInitialized = useInstitutionStore(s => s.hasInitialized)

  useEffect(() => { void initialize() }, [initialize])

  if (!hasInitialized || isLoading) return <LoadingScreen />
  if (!membership) return <Navigate to="/institutions/signin" replace />
  return <>{children}</>
}
