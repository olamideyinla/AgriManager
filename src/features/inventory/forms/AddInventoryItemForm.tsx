import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { ArrowLeft } from 'lucide-react'
import { db } from '../../../core/database/db'
import { useAuthStore } from '../../../stores/auth-store'
import { useUIStore } from '../../../stores/ui-store'
import { useInventoryItems } from '../../../core/database/hooks/use-inventory'
import { LimitGate } from '../../../shared/components/LimitGate'
import { newId, nowIso } from '../../../shared/types/base'
import type { InventoryCategory } from '../../../shared/types'

interface FormValues {
  name:              string
  category:          InventoryCategory
  unitOfMeasurement: string
  openingStock:      string
  reorderPoint:      string
  reorderQuantity:   string
}

const CATEGORY_OPTIONS: { value: InventoryCategory; label: string }[] = [
  { value: 'feed',       label: 'Feed'       },
  { value: 'medication', label: 'Medication' },
  { value: 'fertilizer', label: 'Fertilizer' },
  { value: 'seed',       label: 'Seed'       },
  { value: 'chemical',   label: 'Chemical'   },
  { value: 'fuel',       label: 'Fuel'       },
  { value: 'packaging',  label: 'Packaging'  },
  { value: 'produce',    label: 'Produce'    },
  { value: 'other',      label: 'Other'      },
]

export default function AddInventoryItemForm() {
  const navigate = useNavigate()
  const userId   = useAuthStore(s => s.user?.id)
  const addToast = useUIStore(s => s.addToast)
  const [isSaving, setIsSaving] = useState(false)

  const existingItems = useInventoryItems()

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      name: '', category: 'feed', unitOfMeasurement: '',
      openingStock: '0', reorderPoint: '', reorderQuantity: '',
    },
  })

  const onSubmit = async (values: FormValues) => {
    if (!userId) return
    const user = await db.appUsers.get(userId)
    if (!user) return

    setIsSaving(true)
    try {
      const id  = newId()
      const now = nowIso()
      const openingStock = parseFloat(values.openingStock) || 0

      await db.inventoryItems.add({
        id,
        organizationId:    user.organizationId,
        category:          values.category,
        name:              values.name.trim(),
        unitOfMeasurement: values.unitOfMeasurement.trim(),
        currentStock:      openingStock,
        reorderPoint:      values.reorderPoint ? parseFloat(values.reorderPoint) : undefined,
        reorderQuantity:   values.reorderQuantity ? parseFloat(values.reorderQuantity) : undefined,
        createdAt:         now,
        updatedAt:         now,
        syncStatus:        'pending',
      })

      if (openingStock > 0) {
        await db.inventoryTransactions.add({
          id:         newId(),
          inventoryItemId: id,
          type:       'in',
          quantity:   openingStock,
          date:       now.split('T')[0],
          recordedBy: userId,
          notes:      'Opening stock',
          createdAt:  now,
          updatedAt:  now,
          syncStatus: 'pending',
        })
      }

      addToast({ message: 'Item added', type: 'success' })
      navigate(`/inventory/${id}`)
    } catch {
      addToast({ message: 'Failed to save — try again', type: 'error' })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="min-h-dvh bg-gray-50 flex flex-col">
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="flex items-center gap-3 px-4 pt-4 pb-3">
          <button onClick={() => navigate(-1)} className="touch-target -ml-2 text-gray-600">
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-base font-bold text-gray-900">Add New Item</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-8">
        <LimitGate limitKey="maxInventoryItems" currentCount={existingItems?.length ?? 0}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="card space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Item Name *</label>
                <input {...register('name', { required: true })} placeholder="e.g. Layer Mash"
                  className={`input-base ${errors.name ? 'border-red-400' : ''}`} />
                {errors.name && <p className="text-xs text-red-500 mt-1">Required</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Category *</label>
                <select {...register('category', { required: true })} className="input-base bg-white">
                  {CATEGORY_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Unit of Measurement *</label>
                <input {...register('unitOfMeasurement', { required: true })} placeholder="e.g. kg, bags, liters"
                  className={`input-base ${errors.unitOfMeasurement ? 'border-red-400' : ''}`} />
                {errors.unitOfMeasurement && <p className="text-xs text-red-500 mt-1">Required</p>}
              </div>
            </div>

            <div className="card space-y-3">
              <h2 className="text-sm font-semibold text-gray-700">Opening Stock</h2>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Quantity on hand</label>
                <input {...register('openingStock')} type="number" step="any" min="0" placeholder="0"
                  className="input-base" />
              </div>
            </div>

            <div className="card space-y-3">
              <h2 className="text-sm font-semibold text-gray-700">Reorder Alert (optional)</h2>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Reorder point</label>
                <input {...register('reorderPoint')} type="number" step="any" min="0" placeholder="Alert when stock falls to…"
                  className="input-base" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Reorder quantity</label>
                <input {...register('reorderQuantity')} type="number" step="any" min="0" placeholder="Usual quantity to reorder"
                  className="input-base" />
              </div>
            </div>

            <button type="submit" disabled={isSaving} className="btn-primary w-full py-4 text-base">
              {isSaving ? 'Saving...' : 'Add Item'}
            </button>
          </form>
        </LimitGate>
      </div>
    </div>
  )
}
