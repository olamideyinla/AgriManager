import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Plus, MapPin, Pencil, Loader2, X } from 'lucide-react'
import { db } from '../../core/database/db'
import { useAuthStore } from '../../stores/auth-store'
import { useUIStore } from '../../stores/ui-store'
import { useSubscriptionStore } from '../../stores/subscription-store'
import { TIERS } from '../../core/config/tiers'
import { newId, nowIso } from '../../shared/types/base'
import type { FarmLocation } from '../../shared/types'

const ACRES_TO_HECTARES = 0.404686

type AreaUnit = 'hectares' | 'acres'

interface Draft {
  id?: string
  createdAt?: string
  name: string
  address: string
  areaValue: string
  areaUnit: AreaUnit
  gpsLat: string
  gpsLng: string
  status: 'active' | 'inactive'
}

function emptyDraft(): Draft {
  return { name: '', address: '', areaValue: '', areaUnit: 'hectares', gpsLat: '', gpsLng: '', status: 'active' }
}

function toDraft(loc: FarmLocation): Draft {
  return {
    id: loc.id,
    createdAt: loc.createdAt,
    name: loc.name,
    address: loc.address ?? '',
    areaValue: loc.totalAreaHectares != null ? String(loc.totalAreaHectares) : '',
    areaUnit: 'hectares',
    gpsLat: loc.gpsLatitude != null ? String(loc.gpsLatitude) : '',
    gpsLng: loc.gpsLongitude != null ? String(loc.gpsLongitude) : '',
    status: loc.status,
  }
}

export default function FarmLocationsPage() {
  const navigate = useNavigate()
  const appUser  = useAuthStore(s => s.appUser)
  const orgId    = appUser?.organizationId
  const addToast = useUIStore(s => s.addToast)
  const tier     = useSubscriptionStore(s => s.tier)

  const [draft, setDraft]   = useState<Draft | null>(null)   // null = form closed
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)

  const locations = useLiveQuery(
    () => orgId ? db.farmLocations.where('organizationId').equals(orgId).sortBy('name') : Promise.resolve([] as FarmLocation[]),
    [orgId],
  )

  const maxLocations = TIERS[tier].limits.maxLocations
  const count = locations?.length ?? 0
  const atLimit = maxLocations !== -1 && count >= maxLocations

  const handleGetLocation = () => {
    if (!navigator.geolocation || !draft) {
      addToast({ type: 'error', message: 'Geolocation not supported on this device' })
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraft(d => d && ({ ...d, gpsLat: pos.coords.latitude.toFixed(6), gpsLng: pos.coords.longitude.toFixed(6) }))
        setLocating(false)
      },
      () => { addToast({ type: 'error', message: 'Could not get location' }); setLocating(false) },
      { timeout: 10000 },
    )
  }

  const handleSave = async () => {
    if (!orgId || !draft) return
    if (!draft.name.trim()) { addToast({ type: 'error', message: 'Farm name is required' }); return }

    setSaving(true)
    try {
      const areaNum = draft.areaValue ? parseFloat(draft.areaValue) : NaN
      const totalAreaHectares = !isNaN(areaNum)
        ? (draft.areaUnit === 'acres' ? areaNum * ACRES_TO_HECTARES : areaNum)
        : undefined
      const lat = draft.gpsLat ? parseFloat(draft.gpsLat) : undefined
      const lng = draft.gpsLng ? parseFloat(draft.gpsLng) : undefined
      const now = nowIso()

      const record: FarmLocation = {
        id:                draft.id ?? newId(),
        organizationId:    orgId,
        name:              draft.name.trim(),
        address:           draft.address.trim() || undefined,
        gpsLatitude:       lat != null && !isNaN(lat) ? lat : undefined,
        gpsLongitude:      lng != null && !isNaN(lng) ? lng : undefined,
        totalAreaHectares,
        status:            draft.status,
        createdAt:         draft.createdAt ?? now,
        updatedAt:         now,
        syncStatus:        'pending',
      }
      await db.farmLocations.put(record)
      addToast({ type: 'success', message: draft.id ? 'Farm updated' : 'Farm added' })
      setDraft(null)
    } catch {
      addToast({ type: 'error', message: 'Failed to save — try again' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-dvh bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 pt-safe-top">
        <div className="flex items-center gap-3 py-3">
          <button onClick={() => navigate(-1)} className="w-9 h-9 flex items-center justify-center -ml-1">
            <ArrowLeft className="w-5 h-5 text-gray-500" />
          </button>
          <h1 className="text-lg font-semibold text-gray-900 flex-1">Farm Locations</h1>
          {!draft && !atLimit && (
            <button
              onClick={() => setDraft(emptyDraft())}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 text-white rounded-lg text-sm font-medium"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          )}
        </div>
      </div>

      <div className="px-4 py-5 space-y-4 max-w-lg mx-auto">
        {/* Plan usage / limit */}
        <p className="text-xs text-gray-500">
          {count} farm{count !== 1 ? 's' : ''}
          {maxLocations !== -1 && ` of ${maxLocations} on your ${TIERS[tier].name} plan`}
        </p>

        {atLimit && !draft && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800">
            You've reached your plan's farm-location limit.{' '}
            <button onClick={() => navigate('/settings/subscription')} className="font-semibold underline">
              Upgrade
            </button>{' '}
            to add more.
          </div>
        )}

        {/* Add/Edit form */}
        {draft && (
          <div className="card p-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-gray-800">{draft.id ? 'Edit farm' : 'New farm'}</p>
              <button onClick={() => setDraft(null)} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Farm Name <span className="text-red-500">*</span></label>
              <input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} className="input-base" placeholder="e.g. Green Valley Farm" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea value={draft.address} onChange={e => setDraft({ ...draft, address: e.target.value })} rows={2} className="input-base resize-none" placeholder="e.g. 12 Farm Road, Nakuru" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Area <span className="text-gray-400 font-normal">(optional)</span></label>
              <div className="flex gap-2">
                <input value={draft.areaValue} onChange={e => setDraft({ ...draft, areaValue: e.target.value })} type="number" inputMode="decimal" min="0" className="input-base flex-1" placeholder="e.g. 10" />
                <div className="flex bg-gray-100 rounded-xl p-1 gap-1 flex-shrink-0">
                  {(['hectares', 'acres'] as const).map(u => (
                    <button key={u} type="button" onClick={() => setDraft({ ...draft, areaUnit: u })}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${draft.areaUnit === u ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-500'}`}>
                      {u === 'hectares' ? 'ha' : 'ac'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">GPS Coordinates <span className="text-gray-400 font-normal">(optional)</span></label>
              <button type="button" onClick={handleGetLocation} disabled={locating} className="btn-secondary w-full flex items-center justify-center gap-2 py-2.5">
                {locating ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
                {locating ? 'Getting location…' : 'Use my current location'}
              </button>
              {draft.gpsLat && draft.gpsLng && (
                <p className="mt-1.5 text-xs text-emerald-600 font-medium">✓ {parseFloat(draft.gpsLat).toFixed(4)}°, {parseFloat(draft.gpsLng).toFixed(4)}°</p>
              )}
            </div>

            {draft.id && (
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Active</span>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, status: draft.status === 'active' ? 'inactive' : 'active' })}
                  className={`w-11 h-6 rounded-full transition-colors relative ${draft.status === 'active' ? 'bg-primary-600' : 'bg-gray-300'}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${draft.status === 'active' ? 'left-[22px]' : 'left-0.5'}`} />
                </button>
              </div>
            )}

            <button onClick={handleSave} disabled={saving} className="btn-primary w-full py-3 disabled:opacity-50">
              {saving ? 'Saving…' : draft.id ? 'Save Changes' : 'Add Farm'}
            </button>
          </div>
        )}

        {/* List */}
        {!draft && (
          <div className="space-y-2">
            {locations === undefined ? (
              <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
            ) : locations.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <MapPin className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No farms yet</p>
                <button onClick={() => setDraft(emptyDraft())} className="mt-3 text-sm text-primary-600 font-semibold">Add your first farm</button>
              </div>
            ) : (
              locations.map(loc => (
                <div key={loc.id} className="card p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-900 text-sm truncate">{loc.name}</p>
                      {loc.status === 'inactive' && <span className="text-xs px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500">inactive</span>}
                    </div>
                    {loc.address && <p className="text-xs text-gray-500 truncate mt-0.5">{loc.address}</p>}
                    {loc.totalAreaHectares != null && <p className="text-xs text-gray-400 mt-0.5">{loc.totalAreaHectares.toFixed(2)} ha</p>}
                  </div>
                  <button onClick={() => setDraft(toDraft(loc))} className="text-gray-400 hover:text-primary-600 p-1">
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
