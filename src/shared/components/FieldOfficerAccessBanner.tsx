import { useEffect, useState } from 'react'
import { UserCog, Loader2, ShieldOff } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { useAuthStore } from '../../stores/auth-store'
import type { FieldOfficerAssignmentStatus } from '../types/institution'

interface MyAssignment {
  id: string
  status: FieldOfficerAssignmentStatus
  invitedAt: string
  inviteExpiresAt: string
  notes: string | null
  institutionName: string | null
  fieldOfficerName: string | null
}

function mapRow(row: Record<string, unknown>): MyAssignment {
  return {
    id:               row.id as string,
    status:           row.status as FieldOfficerAssignmentStatus,
    invitedAt:        row.invited_at as string,
    inviteExpiresAt:  row.invite_expires_at as string,
    notes:            row.notes as string | null,
    institutionName:  row.institution_name as string | null,
    fieldOfficerName: row.field_officer_name as string | null,
  }
}

export function FieldOfficerAccessBanner() {
  // Deliberately the RAW app user, not useEffectiveAppUser() — same
  // reasoning as SponsorshipConsentBanner: a "viewing as owner" preview
  // session must never be able to grant or revoke data access.
  const appUser = useAuthStore(s => s.appUser)
  const isOwner = appUser?.role === 'owner'

  const [assignments, setAssignments] = useState<MyAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [responding, setResponding] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!isOwner) {
        if (!cancelled) setLoading(false)
        return
      }
      const { data } = await supabase.rpc('list_my_field_officer_assignments')
      if (cancelled) return
      setAssignments(((data ?? []) as Record<string, unknown>[]).map(mapRow))
      setLoading(false)
    })()
    return () => { cancelled = true }
  }, [isOwner])

  const respond = async (id: string, action: 'accept' | 'decline' | 'revoke') => {
    setResponding(id)
    setError(null)
    const fn = action === 'accept' ? 'accept_field_officer_access'
      : action === 'decline' ? 'decline_field_officer_access'
      : 'revoke_field_officer_access'
    const { error: err } = await supabase.rpc(fn, { p_assignment_id: id })
    setResponding(null)
    if (err) { setError(err.message); return }
    if (action === 'accept') {
      setAssignments(prev => prev.map(a => a.id === id ? { ...a, status: 'active' } : a))
    } else {
      setAssignments(prev => prev.filter(a => a.id !== id))
    }
  }

  if (loading) return null

  const now = new Date().toISOString()
  const pending = assignments.filter(a => a.status === 'pending_consent' && a.inviteExpiresAt > now)
  const active = assignments.filter(a => a.status === 'active')

  if (pending.length === 0 && active.length === 0) return null

  return (
    <div className="space-y-3">
      {pending.map(a => (
        <div key={a.id} className="rounded-2xl border border-code-sky/30 bg-code-sky/10 p-4">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-code-sky/15 text-code-sky">
              <UserCog size={18} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-ag-ink">
                {a.institutionName ?? 'An institution'} wants {a.fieldOfficerName ?? 'a field officer'} to support your farm
              </p>
              <p className="mt-0.5 text-xs text-ag-body">
                They'll be able to see a basic activity summary — production unit counts and active status, not your records.
                {a.notes ? ` ${a.notes}` : ''}
              </p>
              {error && <p className="mt-1 text-xs text-code-coral">{error}</p>}
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => void respond(a.id, 'accept')}
                  disabled={responding !== null}
                  className="flex items-center gap-1.5 rounded-full bg-code-sky px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-code-sky/90 disabled:opacity-60"
                >
                  {responding === a.id ? <Loader2 size={13} className="animate-spin" /> : null}
                  Accept
                </button>
                <button
                  onClick={() => void respond(a.id, 'decline')}
                  disabled={responding !== null}
                  className="flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-ag-body border border-ag-border transition-colors hover:bg-ag-subtle disabled:opacity-60"
                >
                  Decline
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}

      {active.length > 0 && (
        <div className="rounded-2xl border border-ag-border bg-white p-4">
          <p className="text-xs font-bold text-ag-body uppercase tracking-wide mb-2">Field officers with access</p>
          <div className="divide-y divide-ag-border/60">
            {active.map(a => (
              <div key={a.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm text-ag-ink truncate">{a.fieldOfficerName ?? 'Field officer'}</p>
                  <p className="text-xs text-ag-body truncate">{a.institutionName ?? 'Institution'}</p>
                </div>
                <button
                  onClick={() => void respond(a.id, 'revoke')}
                  disabled={responding === a.id}
                  title="Revoke access"
                  className="flex items-center gap-1 text-xs font-semibold text-code-coral hover:underline disabled:opacity-50 flex-shrink-0"
                >
                  {responding === a.id ? <Loader2 size={12} className="animate-spin" /> : <ShieldOff size={12} />}
                  Revoke
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
