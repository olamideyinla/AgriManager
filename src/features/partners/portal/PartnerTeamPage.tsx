import { useState } from 'react'
import { Plus, X, Building2 } from 'lucide-react'
import { usePartnerStore } from '../../../stores/partner-store'
import { partnerSupabase } from '../../../core/config/supabase-partner'
import type { PartnerRepresentative } from '../../../shared/types/partner'

const MAX_REPRESENTATIVES = 3

export default function PartnerTeamPage() {
  const partner = usePartnerStore(s => s.partner)
  const refreshPartner = usePartnerStore(s => s.refreshPartner)

  const [name, setName]   = useState('')
  const [email, setEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState<string | null>(null)

  if (!partner) return null

  const representatives = partner.representatives

  const save = async (next: PartnerRepresentative[]) => {
    setSaving(true)
    setError(null)
    const { error: err } = await partnerSupabase
      .from('partners')
      .update({ representatives: next })
      .eq('id', partner.id)
    if (err) {
      setError(err.message)
    } else {
      await refreshPartner()
    }
    setSaving(false)
  }

  const addRepresentative = () => {
    if (!name.trim() || !email.trim() || representatives.length >= MAX_REPRESENTATIVES) return
    void save([...representatives, { name: name.trim(), email: email.trim() }])
    setName('')
    setEmail('')
  }

  const removeRepresentative = (idx: number) => {
    void save(representatives.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-bold text-gray-900 text-lg flex items-center gap-2">
          <Building2 size={18} className="text-primary-600" /> {partner.businessName ?? 'Your Business'}
        </h1>
        <p className="text-sm text-gray-500">Representatives authorised to act on behalf of your business account.</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">{error}</div>
      )}

      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4 space-y-3">
        {representatives.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No representatives added yet.</p>
        ) : (
          <div className="space-y-2">
            {representatives.map((rep, i) => (
              <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2.5">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{rep.name}</p>
                  <p className="text-xs text-gray-400 truncate">{rep.email}</p>
                </div>
                <button onClick={() => removeRepresentative(i)} disabled={saving} className="text-gray-400 hover:text-red-500 disabled:opacity-40">
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {representatives.length < MAX_REPRESENTATIVES && (
          <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
            <input value={name} onChange={e => setName(e.target.value)} type="text" placeholder="Name" className="input-base flex-1" />
            <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="Email" className="input-base flex-1" />
            <button onClick={addRepresentative} disabled={saving} className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary-50 text-primary-600 hover:bg-primary-100 flex-shrink-0 disabled:opacity-40">
              <Plus size={16} />
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400">
        Representatives are contact records on your business account, not separate portal logins — sign-in access is managed through this one account for now.
      </p>
    </div>
  )
}
