import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2, Copy, Check, UserPlus, Search, PlusCircle, Receipt, DollarSign, ChevronDown, ChevronUp, Send } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { env } from '../../core/config/env'
import { CURRENCY_MAP } from '../../core/config/currencies'
import { useAdminAuditLog } from '../../core/database/hooks/useAdminAuditLog'
import { newRequestId } from '../../shared/utils/request-id'
import type {
  Institution, InstitutionUser, SponsoredEntitlement, InstitutionProgramme, FieldOfficerAssignment,
  InstitutionInvoice, InstitutionInvoiceLineItem, InstitutionInvoiceStatus,
  InstitutionVerificationStatus, InstitutionAccountStatus, EntitlementTier, ProgrammeStatus, FieldOfficerAssignmentStatus,
} from '../../shared/types/institution'

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(6)))
    .map(b => chars[b % chars.length])
    .join('')
}

function mapInstitutionRow(row: Record<string, unknown>): Institution {
  return {
    id:                 row.id as string,
    name:               row.name as string,
    category:           row.category as string | null,
    country:            row.country as string | null,
    website:            row.website as string | null,
    contactName:        row.contact_name as string | null,
    contactEmail:       row.contact_email as string | null,
    contactPhone:       row.contact_phone as string | null,
    verificationStatus: row.verification_status as InstitutionVerificationStatus,
    accountStatus:      row.account_status as InstitutionAccountStatus,
    createdAt:          row.created_at as string,
    updatedAt:          row.updated_at as string,
  }
}

function mapEntitlementRow(row: Record<string, unknown>): SponsoredEntitlement {
  const org = row.organizations as { name?: string } | { name?: string }[] | null
  const orgName = Array.isArray(org) ? org[0]?.name : org?.name
  return {
    id:             row.id as string,
    institutionId:  row.institution_id as string,
    organizationId: row.organization_id as string,
    tier:           row.tier as EntitlementTier,
    status:         row.status as SponsoredEntitlement['status'],
    startsAt:       row.starts_at as string,
    expiresAt:      row.expires_at as string | null,
    notes:          row.notes as string | null,
    createdAt:      row.created_at as string,
    updatedAt:      row.updated_at as string,
    organizationName: orgName ?? null,
  }
}

const ENTITLEMENT_BADGE: Record<string, string> = {
  pending_consent: 'bg-blue-100 text-blue-700',
  active:          'bg-green-100 text-green-700',
  expired:         'bg-gray-100 text-gray-600',
  cancelled:       'bg-gray-100 text-gray-600',
  suspended:       'bg-amber-100 text-amber-700',
  declined:        'bg-red-100 text-red-700',
}

const ENTITLEMENT_LABEL: Record<string, string> = {
  pending_consent: 'Awaiting farmer',
}

const PROGRAMME_BADGE: Record<ProgrammeStatus, string> = {
  draft:     'bg-gray-100 text-gray-600',
  active:    'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
}

function mapProgrammeRow(row: Record<string, unknown>): InstitutionProgramme {
  return {
    id:            row.id as string,
    institutionId: row.institution_id as string,
    name:          row.name as string,
    description:   row.description as string | null,
    status:        row.status as ProgrammeStatus,
    startDate:     row.start_date as string | null,
    endDate:       row.end_date as string | null,
    createdAt:     row.created_at as string,
    updatedAt:     row.updated_at as string,
  }
}

const FIELD_OFFICER_BADGE: Record<FieldOfficerAssignmentStatus, string> = {
  pending_consent: 'bg-blue-100 text-blue-700',
  active:          'bg-green-100 text-green-700',
  declined:        'bg-red-100 text-red-700',
  revoked:         'bg-gray-100 text-gray-600',
}

const INVOICE_BADGE: Record<InstitutionInvoiceStatus, string> = {
  issued:    'bg-amber-100 text-amber-700',
  paid:      'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-600',
}

function mapInvoiceRow(row: Record<string, unknown>): InstitutionInvoice {
  return {
    id:               row.id as string,
    institutionId:    row.institution_id as string,
    periodStart:      row.period_start as string,
    periodEnd:        row.period_end as string,
    currency:         row.currency as string,
    totalAmount:      Number(row.total_amount),
    status:           row.status as InstitutionInvoiceStatus,
    paymentReference: row.payment_reference as string | null,
    notes:            row.notes as string | null,
    issuedAt:         row.issued_at as string,
    paidAt:           row.paid_at as string | null,
    createdAt:        row.created_at as string,
    updatedAt:        row.updated_at as string,
  }
}

function mapInvoiceLineItemRow(row: Record<string, unknown>): InstitutionInvoiceLineItem {
  return {
    id:                     row.id as string,
    invoiceId:              row.invoice_id as string,
    institutionId:          row.institution_id as string,
    sponsoredEntitlementId: row.sponsored_entitlement_id as string | null,
    organizationName:       row.organization_name as string,
    tier:                   row.tier as EntitlementTier,
    activeDays:             row.active_days as number,
    dailyRate:              Number(row.daily_rate),
    amount:                 Number(row.amount),
    createdAt:              row.created_at as string,
  }
}

function mapFieldOfficerRow(row: Record<string, unknown>): FieldOfficerAssignment {
  const org = row.organizations as { name?: string } | { name?: string }[] | null
  const orgName = Array.isArray(org) ? org[0]?.name : org?.name
  return {
    id:                 row.id as string,
    institutionId:      row.institution_id as string,
    fieldOfficerUserId: row.field_officer_user_id as string,
    organizationId:     row.organization_id as string,
    status:             row.status as FieldOfficerAssignmentStatus,
    invitedAt:          row.invited_at as string,
    inviteExpiresAt:    row.invite_expires_at as string,
    respondedAt:        row.responded_at as string | null,
    notes:              row.notes as string | null,
    createdAt:          row.created_at as string,
    updatedAt:          row.updated_at as string,
    organizationName:   orgName ?? null,
  }
}

export default function AdminInstitutionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { logAdminAction } = useAdminAuditLog()

  const [institution, setInstitution] = useState<Institution | null>(null)
  const [staff, setStaff]             = useState<InstitutionUser[]>([])
  const [entitlements, setEntitlements] = useState<SponsoredEntitlement[]>([])
  const [programmes, setProgrammes]   = useState<InstitutionProgramme[]>([])
  const [fieldOfficers, setFieldOfficers] = useState<FieldOfficerAssignment[]>([])
  const [invoices, setInvoices]       = useState<InstitutionInvoice[]>([])
  const [loading, setLoading]         = useState(true)
  const [refreshKey, setRefreshKey]   = useState(0)
  const [updating, setUpdating]       = useState(false)
  const [generateInvoiceOpen, setGenerateInvoiceOpen] = useState(false)
  const [expandedInvoiceId, setExpandedInvoiceId] = useState<string | null>(null)
  const [lineItemsByInvoice, setLineItemsByInvoice] = useState<Map<string, InstitutionInvoiceLineItem[]>>(new Map())
  const [markingPaidId, setMarkingPaidId] = useState<string | null>(null)

  const [inviteRole, setInviteRole]   = useState<'owner' | 'staff'>('owner')
  const [inviteCode, setInviteCode]   = useState<string | null>(null)
  const [creatingInvite, setCreatingInvite] = useState(false)
  const [copied, setCopied]           = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [sendingInvite, setSendingInvite] = useState(false)
  const [inviteSent, setInviteSent]   = useState(false)
  const [inviteSendError, setInviteSendError] = useState<string | null>(null)

  const [addEntOpen, setAddEntOpen]   = useState(false)

  useEffect(() => {
    if (!id) return
    void (async () => {
      setLoading(true)
      const [instRes, staffRes, entRes, progRes, foRes, invRes] = await Promise.all([
        supabase.from('institutions').select('*').eq('id', id).single(),
        supabase.rpc('admin_list_institution_users', { p_institution_id: id }),
        supabase.from('sponsored_entitlements').select('*, organizations(name)').eq('institution_id', id).order('created_at', { ascending: false }),
        supabase.from('institution_programmes').select('*').eq('institution_id', id).order('created_at', { ascending: false }),
        supabase.from('field_officer_assignments').select('*, organizations(name)').eq('institution_id', id).order('created_at', { ascending: false }),
        supabase.from('institution_invoices').select('*').eq('institution_id', id).order('created_at', { ascending: false }),
      ])
      if (instRes.data) setInstitution(mapInstitutionRow(instRes.data as Record<string, unknown>))
      setStaff(((staffRes.data ?? []) as Record<string, unknown>[]).map(r => ({
        id: r.id as string,
        institutionId: id,
        userId: r.user_id as string,
        role: r.role as InstitutionUser['role'],
        isActive: r.is_active as boolean,
        createdAt: r.created_at as string,
        email: r.email as string | null,
        fullName: r.full_name as string | null,
      })))
      setEntitlements(((entRes.data ?? []) as Record<string, unknown>[]).map(mapEntitlementRow))
      setProgrammes(((progRes.data ?? []) as Record<string, unknown>[]).map(mapProgrammeRow))
      setFieldOfficers(((foRes.data ?? []) as Record<string, unknown>[]).map(mapFieldOfficerRow))
      setInvoices(((invRes.data ?? []) as Record<string, unknown>[]).map(mapInvoiceRow))
      setLoading(false)
    })()
  }, [id, refreshKey])

  const updateVerification = async (status: InstitutionVerificationStatus) => {
    if (!id || !institution) return
    setUpdating(true)
    const { error } = await supabase.from('institutions').update({ verification_status: status, updated_at: new Date().toISOString() }).eq('id', id)
    if (!error) {
      setInstitution({ ...institution, verificationStatus: status })
      await logAdminAction('institutions', id, 'status_change', `Marked ${institution.name} as ${status}`)
    }
    setUpdating(false)
  }

  const toggleSuspend = async () => {
    if (!id || !institution) return
    const next: InstitutionAccountStatus = institution.accountStatus === 'suspended' ? 'active' : 'suspended'
    setUpdating(true)
    const { error } = await supabase.from('institutions').update({ account_status: next, updated_at: new Date().toISOString() }).eq('id', id)
    if (!error) {
      setInstitution({ ...institution, accountStatus: next })
      await logAdminAction('institutions', id, 'status_change', `${next === 'suspended' ? 'Suspended' : 'Reinstated'} ${institution.name}`)
    }
    setUpdating(false)
  }

  const createInvite = async () => {
    if (!id) return
    setCreatingInvite(true)
    const code = generateInviteCode()
    const { error } = await supabase.from('institution_invites').insert({ invite_code: code, institution_id: id, role: inviteRole })
    setCreatingInvite(false)
    if (!error) {
      setInviteCode(code)
      setInviteEmail(institution?.contactEmail ?? '')
      await logAdminAction('institution_invites', id, 'create', `Invited a new ${inviteRole} to ${institution?.name ?? id}`)
    }
  }

  const inviteLink = inviteCode ? `${window.location.origin}/institutions/join?code=${inviteCode}` : null
  const copyLink = () => {
    if (!inviteLink) return
    void navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const sendInviteEmail = async () => {
    if (!inviteLink || !inviteEmail.trim() || !id) return
    setSendingInvite(true)
    setInviteSendError(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('No active session')

      const requestId = newRequestId()
      const res = await fetch(`${env.supabaseUrl}/functions/v1/send-notice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
          'X-Request-Id': requestId,
        },
        body: JSON.stringify({
          to: inviteEmail.trim(),
          template: 'institution-invite',
          vars: { institutionName: institution?.name ?? 'An institution', role: inviteRole, inviteLink },
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        console.warn(`[admin] send-notice (${requestId}) failed:`, json.error)
        throw new Error(json.error ?? `Send failed (${res.status})`)
      }

      setInviteSent(true)
      await logAdminAction('institution_invites', id, 'notify', `Emailed invite link to ${inviteEmail.trim()} for ${institution?.name ?? id}`)
    } catch (e) {
      setInviteSendError(e instanceof Error ? e.message : 'Failed to send')
    } finally {
      setSendingInvite(false)
    }
  }

  const toggleLineItems = async (invoiceId: string) => {
    if (expandedInvoiceId === invoiceId) { setExpandedInvoiceId(null); return }
    setExpandedInvoiceId(invoiceId)
    if (lineItemsByInvoice.has(invoiceId)) return
    const { data } = await supabase.from('institution_invoice_line_items').select('*').eq('invoice_id', invoiceId).order('created_at', { ascending: true })
    setLineItemsByInvoice(prev => new Map(prev).set(invoiceId, ((data ?? []) as Record<string, unknown>[]).map(mapInvoiceLineItemRow)))
  }

  const markInvoicePaid = async (invoiceId: string, reference: string) => {
    setMarkingPaidId(invoiceId)
    const { error } = await supabase.rpc('mark_institution_invoice_paid', { p_invoice_id: invoiceId, p_payment_reference: reference })
    setMarkingPaidId(null)
    if (!error) {
      await logAdminAction('institution_invoices', invoiceId, 'mark_paid', `Marked invoice ${invoiceId} paid (ref: ${reference})`)
      setRefreshKey(k => k + 1)
    }
  }

  const cancelEntitlement = async (entId: string) => {
    if (!id) return
    setUpdating(true)
    const { error } = await supabase.from('sponsored_entitlements').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', entId)
    if (!error) {
      await logAdminAction('sponsored_entitlements', entId, 'status_change', 'Cancelled sponsored entitlement')
      setRefreshKey(k => k + 1)
    }
    setUpdating(false)
  }

  if (loading && !institution) {
    return (
      <div className="min-h-dvh bg-gray-50 flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-gray-300" />
      </div>
    )
  }

  if (!institution) {
    return (
      <div className="min-h-dvh bg-gray-50 flex items-center justify-center text-gray-500 text-sm">
        Institution not found.
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      <header className="bg-primary-700 text-white px-4 pt-safe-top">
        <div className="max-w-3xl mx-auto flex items-center gap-3 py-4">
          <button onClick={() => navigate('/admin/institutions')} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white">
            <ChevronLeft size={20} />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg truncate">{institution.name}</h1>
            <p className="text-xs text-primary-200">{institution.category ?? 'Institution'} · {institution.country ?? '—'}</p>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Status + actions */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <div className="flex items-center gap-2 flex-wrap mb-3">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
              institution.verificationStatus === 'verified' ? 'bg-green-100 text-green-700' :
              institution.verificationStatus === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
            }`}>
              {institution.verificationStatus}
            </span>
            {institution.accountStatus === 'suspended' && (
              <span className="text-xs bg-gray-800 text-white px-2.5 py-1 rounded-full font-bold">Suspended</span>
            )}
          </div>
          <div className="text-sm text-gray-600 space-y-1 mb-4">
            {institution.contactName && <p>{institution.contactName}</p>}
            {institution.contactEmail && <p className="text-gray-400">{institution.contactEmail}</p>}
            {institution.contactPhone && <p className="text-gray-400">{institution.contactPhone}</p>}
            {institution.website && <p className="text-gray-400">{institution.website}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {institution.verificationStatus === 'pending' && (
              <>
                <button onClick={() => void updateVerification('verified')} disabled={updating} className="bg-green-600 text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-60">Verify</button>
                <button onClick={() => void updateVerification('rejected')} disabled={updating} className="bg-gray-100 text-gray-700 text-xs font-semibold px-4 py-2 rounded-lg hover:bg-gray-200 disabled:opacity-60">Reject</button>
              </>
            )}
            {institution.verificationStatus === 'verified' && (
              <button onClick={() => void toggleSuspend()} disabled={updating} className={`text-xs font-semibold px-4 py-2 rounded-lg disabled:opacity-60 ${institution.accountStatus === 'suspended' ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-orange-100 text-orange-700 hover:bg-orange-200'}`}>
                {institution.accountStatus === 'suspended' ? 'Reinstate' : 'Suspend'}
              </button>
            )}
          </div>
        </div>

        {/* Invite staff */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="font-bold text-gray-900 text-sm flex items-center gap-2 mb-3">
            <UserPlus size={16} /> Invite Staff
          </h2>
          {inviteLink ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input readOnly value={inviteLink} className="input-base flex-1 text-xs" />
                <button onClick={copyLink} className="btn-secondary px-3 flex items-center gap-1 text-xs">
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={e => { setInviteEmail(e.target.value); setInviteSent(false) }}
                  placeholder="recipient@example.com"
                  className="input-base flex-1 text-xs"
                />
                <button
                  onClick={() => void sendInviteEmail()}
                  disabled={sendingInvite || inviteSent || !inviteEmail.trim()}
                  className="btn-secondary px-3 flex items-center gap-1 text-xs whitespace-nowrap disabled:opacity-60"
                >
                  {sendingInvite ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  {inviteSent ? 'Sent' : 'Send by Email'}
                </button>
              </div>
              {inviteSendError && <p className="text-xs text-red-600">{inviteSendError}</p>}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <select value={inviteRole} onChange={e => setInviteRole(e.target.value as 'owner' | 'staff')} className="input-base w-36 text-sm">
                <option value="owner">Owner</option>
                <option value="staff">Staff</option>
              </select>
              <button onClick={() => void createInvite()} disabled={creatingInvite} className="btn-primary text-sm flex items-center gap-2">
                {creatingInvite ? <Loader2 size={16} className="animate-spin" /> : 'Generate Invite Link'}
              </button>
            </div>
          )}

          {staff.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100 divide-y divide-gray-50">
              {staff.map(s => (
                <div key={s.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm text-gray-800 truncate">{s.fullName ?? s.email}</p>
                    <p className="text-xs text-gray-400">{s.email}</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary-50 text-primary-700 capitalize flex-shrink-0">{s.role}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Programmes — read-only; institutions manage these themselves from their own portal */}
        {programmes.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h2 className="font-bold text-gray-900 text-sm mb-3">Programmes</h2>
            <div className="divide-y divide-gray-50">
              {programmes.map(p => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-800 truncate">{p.name}</p>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize flex-shrink-0 ${PROGRAMME_BADGE[p.status]}`}>{p.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Field officer assignments — read-only; institutions manage these themselves */}
        {fieldOfficers.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h2 className="font-bold text-gray-900 text-sm mb-3">Field Officers</h2>
            <div className="divide-y divide-gray-50">
              {fieldOfficers.map(f => (
                <div key={f.id} className="py-2.5 flex items-center justify-between gap-3">
                  <p className="text-sm text-gray-800 truncate">
                    {staff.find(s => s.userId === f.fieldOfficerUserId)?.fullName ?? 'Staff member'} → {f.organizationName ?? 'Farmer organization'}
                  </p>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize flex-shrink-0 ${FIELD_OFFICER_BADGE[f.status]}`}>{f.status.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Billing */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-900 text-sm flex items-center gap-2"><Receipt size={16} /> Billing</h2>
            <button onClick={() => setGenerateInvoiceOpen(true)} className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700">
              <PlusCircle size={14} /> Generate Invoice
            </button>
          </div>
          {invoices.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">No invoices yet.</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {invoices.map(inv => (
                <InvoiceRow
                  key={inv.id}
                  invoice={inv}
                  isOpen={expandedInvoiceId === inv.id}
                  lineItems={lineItemsByInvoice.get(inv.id)}
                  onToggle={() => void toggleLineItems(inv.id)}
                  isMarking={markingPaidId === inv.id}
                  onMarkPaid={markInvoicePaid}
                />
              ))}
            </div>
          )}
        </div>

        {/* Entitlements */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-900 text-sm">Sponsored Licences</h2>
            <button onClick={() => setAddEntOpen(true)} className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700">
              <PlusCircle size={14} /> Add
            </button>
          </div>
          {entitlements.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">No sponsored licences yet.</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {entitlements.map(e => (
                <div key={e.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{e.organizationName ?? e.organizationId}</p>
                    <p className="text-xs text-gray-400">
                      {e.tier.toUpperCase()} · Since {new Date(e.startsAt).toLocaleDateString()}
                      {e.expiresAt && ` · Expires ${new Date(e.expiresAt).toLocaleDateString()}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${ENTITLEMENT_BADGE[e.status]}`}>{ENTITLEMENT_LABEL[e.status] ?? e.status}</span>
                    {(e.status === 'active' || e.status === 'pending_consent') && (
                      <button onClick={() => void cancelEntitlement(e.id)} disabled={updating} className="text-xs text-red-600 hover:underline disabled:opacity-50">Cancel</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {addEntOpen && institution && (
        <AddEntitlementPanel
          institutionId={institution.id}
          onClose={() => setAddEntOpen(false)}
          onCreated={() => { setAddEntOpen(false); setRefreshKey(k => k + 1) }}
        />
      )}

      {generateInvoiceOpen && institution && (
        <GenerateInvoicePanel
          institutionId={institution.id}
          onClose={() => setGenerateInvoiceOpen(false)}
          onCreated={() => { setGenerateInvoiceOpen(false); setRefreshKey(k => k + 1) }}
        />
      )}
    </div>
  )
}

function AddEntitlementPanel({ institutionId, onClose, onCreated }: {
  institutionId: string
  onClose: () => void
  onCreated: () => void
}) {
  const { logAdminAction } = useAdminAuditLog()
  const [email, setEmail]         = useState('')
  const [searching, setSearching] = useState(false)
  const [orgId, setOrgId]         = useState<string | null>(null)
  const [notFound, setNotFound]   = useState(false)
  const [tier, setTier]           = useState<EntitlementTier>('pro')
  const [expiresAt, setExpiresAt] = useState('')
  const [notes, setNotes]         = useState('')
  const [forceActive, setForceActive] = useState(false)
  const [creating, setCreating]   = useState(false)
  const [err, setErr]             = useState<string | null>(null)

  const lookup = async () => {
    if (!email.trim()) return
    setSearching(true)
    setNotFound(false)
    setOrgId(null)
    const { data } = await supabase.rpc('lookup_organization_id_by_owner_email', { p_email: email.trim() })
    setSearching(false)
    if (data) setOrgId(data as string)
    else setNotFound(true)
  }

  const create = async () => {
    if (!orgId) return
    setCreating(true)
    setErr(null)
    const { data, error } = await supabase.rpc('request_sponsored_entitlement', {
      p_institution_id: institutionId,
      p_organization_id: orgId,
      p_tier: tier,
      p_expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      p_notes: notes.trim() || null,
      p_force_active: forceActive,
    })

    if (error || !data) {
      setErr(error?.message ?? 'Failed to create entitlement')
      setCreating(false)
      return
    }

    await logAdminAction(
      'sponsored_entitlements',
      data as string,
      'create',
      forceActive
        ? `Force-activated sponsorship for ${email.trim()}'s organization (${tier}, no consent)`
        : `Requested sponsorship consent from ${email.trim()}'s organization (${tier})`
    )
    onCreated()
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-t-3xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <h2 className="font-bold text-gray-900 text-base">Sponsor a Farmer</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div className="overflow-y-auto flex-1 px-4 py-4 space-y-4">
          {!orgId ? (
            <>
              <p className="text-xs text-gray-500">
                Look up the farmer by the email address their organization's owner signed up with.
              </p>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && void lookup()}
                    placeholder="owner@example.com"
                    className="w-full pl-8 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
                    autoFocus
                  />
                </div>
                <button onClick={() => void lookup()} disabled={searching || !email.trim()} className="bg-primary-600 text-white text-sm font-semibold px-4 rounded-xl hover:bg-primary-700 disabled:opacity-50 whitespace-nowrap">
                  {searching ? '…' : 'Find'}
                </button>
              </div>
              {notFound && (
                <p className="text-sm text-gray-400 text-center py-4">
                  No active farm owner found with that email.
                </p>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 p-3 bg-primary-50 rounded-xl border border-primary-200">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-primary-900 text-sm">Organization found</p>
                  <p className="text-xs text-primary-600">{email.trim()}</p>
                </div>
                <button onClick={() => { setOrgId(null); setEmail('') }} className="text-xs text-gray-400 hover:text-gray-600 font-medium">Change</button>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-700 mb-2">Tier</p>
                <div className="flex gap-2">
                  {(['pro', 'x'] as const).map(t => (
                    <button
                      key={t}
                      onClick={() => setTier(t)}
                      className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors uppercase ${
                        tier === t ? 'bg-primary-600 border-primary-600 text-white' : 'bg-white border-gray-200 text-gray-600'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Expires <span className="text-gray-400">(optional)</span></label>
                <input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Notes <span className="text-gray-400">(optional)</span></label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
              </div>

              <label className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl cursor-pointer">
                <input type="checkbox" checked={forceActive} onChange={e => setForceActive(e.target.checked)} className="mt-0.5" />
                <span className="text-xs text-amber-800">
                  <span className="font-semibold">Force-activate without farmer consent.</span> Skips the accept/decline step — use only for support cases. Normally the farmer must accept from their own app first.
                </span>
              </label>

              {err && <p className="text-xs rounded-lg px-3 py-2 bg-red-50 text-red-700">{err}</p>}

              <button
                onClick={() => void create()}
                disabled={creating}
                className="w-full bg-primary-600 text-white font-bold py-3 rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
              >
                {creating ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Sponsoring…</> : forceActive ? 'Force-Activate Sponsorship' : 'Send Sponsorship Request'}
              </button>
              <p className="text-xs text-gray-400 text-center pb-2">
                {forceActive
                  ? `The farmer's subscription upgrades to ${tier.toUpperCase()} immediately.`
                  : "The farmer will see a request to accept or decline in their own app. Nothing activates until they accept."}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function InvoiceRow({ invoice, isOpen, lineItems, onToggle, isMarking, onMarkPaid }: {
  invoice: InstitutionInvoice
  isOpen: boolean
  lineItems: InstitutionInvoiceLineItem[] | undefined
  onToggle: () => void
  isMarking: boolean
  onMarkPaid: (id: string, reference: string) => void
}) {
  const [reference, setReference] = useState('')
  const [showPay, setShowPay] = useState(false)

  return (
    <div className="py-3">
      <button onClick={onToggle} className="w-full flex items-center justify-between gap-3 text-left">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900">
            {invoice.currency} {invoice.totalAmount.toFixed(2)}
          </p>
          <p className="text-xs text-gray-400">
            {new Date(invoice.periodStart).toLocaleDateString()} – {new Date(invoice.periodEnd).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${INVOICE_BADGE[invoice.status]}`}>{invoice.status}</span>
          {isOpen ? <ChevronUp size={14} className="text-gray-300" /> : <ChevronDown size={14} className="text-gray-300" />}
        </div>
      </button>

      {isOpen && (
        <div className="mt-3 space-y-3">
          {!lineItems ? (
            <div className="py-3 flex justify-center"><Loader2 size={16} className="animate-spin text-gray-300" /></div>
          ) : (
            <div className="border border-gray-100 rounded-xl overflow-hidden">
              <div className="divide-y divide-gray-50">
                {lineItems.map(li => (
                  <div key={li.id} className="px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate">{li.organizationName}</p>
                      <p className="text-xs text-gray-400">{li.tier.toUpperCase()} · {li.activeDays} days @ {li.dailyRate.toFixed(4)}/day</p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900 flex-shrink-0">{li.amount.toFixed(2)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {invoice.notes && <p className="text-xs text-gray-400">{invoice.notes}</p>}

          {invoice.status === 'issued' && (
            !showPay ? (
              <button onClick={() => setShowPay(true)} className="text-xs text-green-600 font-medium hover:underline">
                Mark as Paid
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={reference}
                  onChange={e => setReference(e.target.value)}
                  placeholder="Payment reference"
                  className="flex-1 border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-400"
                  autoFocus
                />
                <button
                  onClick={() => onMarkPaid(invoice.id, reference)}
                  disabled={isMarking}
                  className="flex items-center gap-1 bg-green-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-green-700 disabled:opacity-60 whitespace-nowrap"
                >
                  {isMarking ? <Loader2 size={11} className="animate-spin" /> : <DollarSign size={11} />}
                  Paid
                </button>
                <button onClick={() => setShowPay(false)} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
              </div>
            )
          )}

          {invoice.status === 'paid' && invoice.paymentReference && (
            <p className="text-xs text-gray-400">Paid · ref: {invoice.paymentReference}</p>
          )}
        </div>
      )}
    </div>
  )
}

interface InvoiceLinePreview {
  sponsoredEntitlementId: string
  organizationName: string
  tier: EntitlementTier
  activeDays: number
  dailyRate: number
  amount: number
}

function defaultLastMonthRange(): { start: string; end: string } {
  const now = new Date()
  const firstOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonthEnd = new Date(firstOfThisMonth.getTime() - 86400000)
  const lastMonthStart = new Date(lastMonthEnd.getFullYear(), lastMonthEnd.getMonth(), 1)
  const fmt = (d: Date) => d.toISOString().split('T')[0]
  return { start: fmt(lastMonthStart), end: fmt(lastMonthEnd) }
}

function GenerateInvoicePanel({ institutionId, onClose, onCreated }: {
  institutionId: string
  onClose: () => void
  onCreated: () => void
}) {
  const { logAdminAction } = useAdminAuditLog()
  const defaults = defaultLastMonthRange()
  const [periodStart, setPeriodStart] = useState(defaults.start)
  const [periodEnd, setPeriodEnd]     = useState(defaults.end)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [preview, setPreview]         = useState<InvoiceLinePreview[] | null>(null)
  const [notes, setNotes]             = useState('')
  const [creating, setCreating]       = useState(false)
  const [err, setErr]                 = useState<string | null>(null)

  const buildPreview = async () => {
    setLoadingPreview(true)
    setErr(null)
    setPreview(null)
    const { data } = await supabase
      .from('sponsored_entitlements')
      .select('id, tier, responded_at, starts_at, organizations(name)')
      .eq('institution_id', institutionId)
      .eq('status', 'active')
    setLoadingPreview(false)

    const start = new Date(periodStart)
    const end = new Date(periodEnd)
    const lines: InvoiceLinePreview[] = []
    for (const row of (data ?? []) as Record<string, unknown>[]) {
      const tier = row.tier as EntitlementTier
      const activeSince = new Date((row.responded_at ?? row.starts_at) as string)
      const overlapStart = activeSince > start ? activeSince : start
      if (overlapStart > end) continue
      const activeDays = Math.floor((end.getTime() - overlapStart.getTime()) / 86400000) + 1
      if (activeDays <= 0) continue
      const dailyRate = CURRENCY_MAP.DEFAULT[tier].annual / 365
      const org = row.organizations as { name?: string } | { name?: string }[] | null
      const orgName = Array.isArray(org) ? org[0]?.name : org?.name
      lines.push({
        sponsoredEntitlementId: row.id as string,
        organizationName: orgName ?? 'Farmer organization',
        tier,
        activeDays,
        dailyRate,
        amount: Math.round(activeDays * dailyRate * 100) / 100,
      })
    }
    setPreview(lines)
  }

  const total = preview?.reduce((sum, l) => sum + l.amount, 0) ?? 0

  const create = async () => {
    if (!preview || preview.length === 0) return
    setCreating(true)
    setErr(null)
    const { data, error } = await supabase.rpc('create_institution_invoice', {
      p_institution_id: institutionId,
      p_period_start: periodStart,
      p_period_end: periodEnd,
      p_currency: 'USD',
      p_line_items: preview.map(l => ({
        sponsored_entitlement_id: l.sponsoredEntitlementId,
        organization_name: l.organizationName,
        tier: l.tier,
        active_days: l.activeDays,
        daily_rate: l.dailyRate,
      })),
      p_notes: notes.trim() || null,
    })
    setCreating(false)
    if (error || !data) {
      setErr(error?.message ?? 'Failed to create invoice')
      return
    }
    await logAdminAction('institution_invoices', data as string, 'create', `Generated invoice for ${periodStart} – ${periodEnd} (${preview.length} line items)`)
    onCreated()
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-t-3xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1 flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <h2 className="font-bold text-gray-900 text-base">Generate Invoice</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div className="overflow-y-auto flex-1 px-4 py-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Period start</label>
              <input type="date" value={periodStart} onChange={e => { setPeriodStart(e.target.value); setPreview(null) }} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Period end</label>
              <input type="date" value={periodEnd} onChange={e => { setPeriodEnd(e.target.value); setPreview(null) }} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
            </div>
          </div>

          {!preview ? (
            <button onClick={() => void buildPreview()} disabled={loadingPreview} className="btn-secondary w-full text-sm flex items-center justify-center gap-2">
              {loadingPreview ? <Loader2 size={16} className="animate-spin" /> : 'Preview Line Items'}
            </button>
          ) : (
            <>
              {preview.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">No active sponsorships overlap this period.</p>
              ) : (
                <div className="border border-gray-100 rounded-xl overflow-hidden">
                  <div className="divide-y divide-gray-50">
                    {preview.map(l => (
                      <div key={l.sponsoredEntitlementId} className="px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-gray-800 truncate">{l.organizationName}</p>
                          <p className="text-xs text-gray-400">{l.tier.toUpperCase()} · {l.activeDays} days</p>
                        </div>
                        <p className="text-sm font-semibold text-gray-900 flex-shrink-0">{l.amount.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                  <div className="px-3 py-2.5 bg-gray-50 flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-700">Total</p>
                    <p className="text-sm font-bold text-gray-900">USD {total.toFixed(2)}</p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Notes <span className="text-gray-400">(optional)</span></label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400" />
              </div>

              {err && <p className="text-xs rounded-lg px-3 py-2 bg-red-50 text-red-700">{err}</p>}

              <button
                onClick={() => void create()}
                disabled={creating || preview.length === 0}
                className="w-full bg-primary-600 text-white font-bold py-3 rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
              >
                {creating ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Creating…</> : 'Create Invoice'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
