/**
 * AdminPartnerAgreementDetailPage — create or edit a negotiated Institutional/
 * Strategic agreement. Handles both /admin/partner-agreements/new (optionally
 * pre-filled via ?fromEnquiry=<id>) and /admin/partner-agreements/:id (edit).
 */

import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Loader2, Plus, X } from 'lucide-react'
import { supabase } from '../../core/config/supabase'
import { useAdminAuditLog } from '../../core/database/hooks/useAdminAuditLog'
import type { AgreementStatus, DocumentReference, EnquiryCategory } from '../../shared/types/partner'

interface FormState {
  category: EnquiryCategory
  organisationName: string
  country: string
  contactName: string
  contactEmail: string
  startDate: string
  endDate: string
  commercialTerms: string
  commissionStructure: string
  subscriptionArrangement: string
  volumeCommitment: string
  paymentArrangement: string
  reviewDate: string
  status: AgreementStatus
  notes: string
}

const EMPTY_FORM: FormState = {
  category: 'institutional',
  organisationName: '',
  country: '',
  contactName: '',
  contactEmail: '',
  startDate: '',
  endDate: '',
  commercialTerms: '',
  commissionStructure: '',
  subscriptionArrangement: '',
  volumeCommitment: '',
  paymentArrangement: '',
  reviewDate: '',
  status: 'draft',
  notes: '',
}

const STATUS_OPTIONS: AgreementStatus[] = ['draft', 'negotiating', 'awaiting_approval', 'active', 'expired', 'suspended', 'terminated']

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      {children}
    </div>
  )
}

export default function AdminPartnerAgreementDetailPage() {
  const navigate = useNavigate()
  const { logAdminAction } = useAdminAuditLog()
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const isNew = id === 'new' || id === undefined
  const fromEnquiryId = searchParams.get('fromEnquiry')

  const [form, setForm]       = useState<FormState>(EMPTY_FORM)
  const [docs, setDocs]       = useState<DocumentReference[]>([])
  const [docLabel, setDocLabel] = useState('')
  const [docUrl, setDocUrl]     = useState('')
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState<string | null>(null)

  useEffect(() => {
    if (isNew && fromEnquiryId) {
      supabase.from('partner_enquiries').select('*').eq('id', fromEnquiryId).maybeSingle().then(({ data }) => {
        if (!data) return
        setForm(f => ({
          ...f,
          category: data.category,
          organisationName: data.organisation_name ?? '',
          country: data.country ?? '',
          contactName: data.contact_name ?? '',
          contactEmail: data.email ?? '',
          commercialTerms: data.proposed_partnership ?? '',
          notes: [data.commercial_objectives, data.expected_scale, data.integration_requirements, data.distribution_opportunities]
            .filter(Boolean).join('\n'),
        }))
      })
      return
    }
    if (!isNew && id) {
      // loading's initial value is already `!isNew` (true here), so no
      // redundant setLoading(true) is needed before this fetch starts.
      supabase.from('partner_agreements').select('*').eq('id', id).maybeSingle().then(({ data, error: err }) => {
        if (err) { setError(err.message); setLoading(false); return }
        if (data) {
          setForm({
            category: data.category,
            organisationName: data.organisation_name ?? '',
            country: data.country ?? '',
            contactName: data.contact_name ?? '',
            contactEmail: data.contact_email ?? '',
            startDate: data.start_date ?? '',
            endDate: data.end_date ?? '',
            commercialTerms: data.commercial_terms ?? '',
            commissionStructure: data.commission_structure ?? '',
            subscriptionArrangement: data.subscription_arrangement ?? '',
            volumeCommitment: data.volume_commitment ?? '',
            paymentArrangement: data.payment_arrangement ?? '',
            reviewDate: data.review_date ?? '',
            status: data.status,
            notes: data.notes ?? '',
          })
          setDocs((data.document_references as DocumentReference[]) ?? [])
        }
        setLoading(false)
      })
    }
  }, [id, isNew, fromEnquiryId])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(f => ({ ...f, [key]: value }))

  const addDoc = () => {
    if (!docLabel.trim() || !docUrl.trim()) return
    setDocs(d => [...d, { label: docLabel.trim(), url: docUrl.trim() }])
    setDocLabel('')
    setDocUrl('')
  }
  const removeDoc = (idx: number) => setDocs(d => d.filter((_, i) => i !== idx))

  const save = async () => {
    if (!form.organisationName.trim() || !form.country.trim()) {
      setError('Organisation name and country are required')
      return
    }
    setSaving(true)
    setError(null)

    const payload = {
      category: form.category,
      organisation_name: form.organisationName,
      country: form.country,
      contact_name: form.contactName || null,
      contact_email: form.contactEmail || null,
      start_date: form.startDate || null,
      end_date: form.endDate || null,
      commercial_terms: form.commercialTerms || null,
      commission_structure: form.commissionStructure || null,
      subscription_arrangement: form.subscriptionArrangement || null,
      volume_commitment: form.volumeCommitment || null,
      payment_arrangement: form.paymentArrangement || null,
      document_references: docs,
      review_date: form.reviewDate || null,
      status: form.status,
      notes: form.notes || null,
      updated_at: new Date().toISOString(),
    }

    if (isNew) {
      const { data, error: err } = await supabase.from('partner_agreements').insert({
        ...payload,
        enquiry_id: fromEnquiryId || null,
      }).select('id').single()
      if (err) { setError(err.message); setSaving(false); return }
      if (fromEnquiryId) {
        await supabase.from('partner_enquiries').update({ status: 'closed', updated_at: new Date().toISOString() }).eq('id', fromEnquiryId)
      }
      await logAdminAction('partner_agreements', data.id, 'create', `Created agreement for ${form.organisationName}`)
      navigate(`/admin/partner-agreements/${data.id}`, { replace: true })
    } else {
      const { error: err } = await supabase.from('partner_agreements').update(payload).eq('id', id)
      if (err) { setError(err.message); setSaving(false); return }
      await logAdminAction('partner_agreements', id ?? null, 'update', `Updated agreement for ${form.organisationName} (status: ${form.status})`)
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-dvh bg-gray-50 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary-300 border-t-primary-600 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      <header className="bg-primary-700 text-white px-4 pt-safe-top">
        <div className="max-w-2xl mx-auto flex items-center gap-3 py-4">
          <button onClick={() => navigate('/admin/partner-agreements')} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white">
            <ChevronLeft size={20} />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg truncate">{isNew ? 'New Agreement' : form.organisationName}</h1>
            <p className="text-xs text-primary-200">Negotiated Institutional/Strategic terms</p>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-3 text-sm text-red-700">{error}</div>
        )}

        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select value={form.category} onChange={e => set('category', e.target.value as EnquiryCategory)} className="input-base bg-white">
                <option value="institutional">Institutional</option>
                <option value="strategic">Strategic</option>
              </select>
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={e => set('status', e.target.value as AgreementStatus)} className="input-base bg-white capitalize">
                {STATUS_OPTIONS.map(s => <option key={s} value={s} className="capitalize">{s.replace('_', ' ')}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Organisation Name">
            <input value={form.organisationName} onChange={e => set('organisationName', e.target.value)} type="text" className="input-base" />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Country">
              <input value={form.country} onChange={e => set('country', e.target.value)} type="text" className="input-base" />
            </Field>
            <Field label="Review Date">
              <input value={form.reviewDate} onChange={e => set('reviewDate', e.target.value)} type="date" className="input-base" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Contact Name">
              <input value={form.contactName} onChange={e => set('contactName', e.target.value)} type="text" className="input-base" />
            </Field>
            <Field label="Contact Email">
              <input value={form.contactEmail} onChange={e => set('contactEmail', e.target.value)} type="email" className="input-base" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date">
              <input value={form.startDate} onChange={e => set('startDate', e.target.value)} type="date" className="input-base" />
            </Field>
            <Field label="End Date">
              <input value={form.endDate} onChange={e => set('endDate', e.target.value)} type="date" className="input-base" />
            </Field>
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4 space-y-3">
          <h2 className="text-sm font-bold text-gray-800">Negotiated Terms</h2>
          <Field label="Commercial Terms">
            <textarea value={form.commercialTerms} onChange={e => set('commercialTerms', e.target.value)} rows={3} className="input-base resize-none" />
          </Field>
          <Field label="Commission / Pricing Structure">
            <textarea value={form.commissionStructure} onChange={e => set('commissionStructure', e.target.value)} rows={2} className="input-base resize-none" placeholder="e.g. negotiated commission rate, organisation-level pricing, sponsored subscriptions…" />
          </Field>
          <Field label="Subscription Arrangement">
            <textarea value={form.subscriptionArrangement} onChange={e => set('subscriptionArrangement', e.target.value)} rows={2} className="input-base resize-none" />
          </Field>
          <Field label="Volume Commitment">
            <input value={form.volumeCommitment} onChange={e => set('volumeCommitment', e.target.value)} type="text" className="input-base" placeholder="e.g. 2,000 farmer subscriptions over 12 months" />
          </Field>
          <Field label="Payment Arrangement">
            <textarea value={form.paymentArrangement} onChange={e => set('paymentArrangement', e.target.value)} rows={2} className="input-base resize-none" />
          </Field>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4 space-y-3">
          <h2 className="text-sm font-bold text-gray-800">Agreement Documents</h2>
          <p className="text-xs text-gray-400">Links to external documents (e.g. a signed PDF or drive folder) — not file hosting.</p>
          {docs.map((d, i) => (
            <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{d.label}</p>
                <p className="text-xs text-gray-400 truncate">{d.url}</p>
              </div>
              <button onClick={() => removeDoc(i)} className="text-gray-400 hover:text-red-500"><X size={14} /></button>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <input value={docLabel} onChange={e => setDocLabel(e.target.value)} type="text" placeholder="Label" className="input-base flex-1" />
            <input value={docUrl} onChange={e => setDocUrl(e.target.value)} type="text" placeholder="URL" className="input-base flex-1" />
            <button onClick={addDoc} className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary-50 text-primary-600 hover:bg-primary-100 flex-shrink-0">
              <Plus size={16} />
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4">
          <Field label="Internal Notes">
            <textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} className="input-base resize-none" />
          </Field>
        </div>

        <button
          onClick={() => void save()}
          disabled={saving}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {saving ? <Loader2 size={18} className="animate-spin" /> : isNew ? 'Create Agreement' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}
