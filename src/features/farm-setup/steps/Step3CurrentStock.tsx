import { forwardRef, useImperativeHandle } from 'react'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { useLiveQuery } from 'dexie-react-hooks'
import { Lock } from 'lucide-react'
import type { EnterpriseType } from '../../../shared/types'
import {
  ENTERPRISE_ICONS, ENTERPRISE_LABELS,
  INFRA_SECTION_LABEL, ENTERPRISE_TO_INFRA_TYPE,
  STOCK_COUNT_LABEL, BREED_OPTIONS,
} from '../wizard-data'
import { useWizardStore, type StockEntry } from '../wizard-store'
import { DatePickerInput } from '../../../shared/components/wizard/DatePickerInput'
import { SearchableSelect } from '../../../shared/components/wizard/SearchableSelect'
import type { StepHandle } from './Step1Farm'
import { useAuthStore } from '../../../stores/auth-store'
import { useSubscriptionStore } from '../../../stores/subscription-store'
import { TIERS } from '../../../core/config/tiers'
import { db } from '../../../core/database/db'

/** Existing (already-synced-or-local) production-unit count for this org, so
 * the free-tier cap applies across wizard sessions, not just within one. */
function useExistingEnterpriseCount(): number {
  const orgId = useAuthStore(s => s.appUser?.organizationId)
  return useLiveQuery(async () => {
    if (!orgId) return 0
    const locations = await db.farmLocations.where('organizationId').equals(orgId).toArray()
    const locIds = new Set(locations.map(l => l.id))
    const infras = await db.infrastructures.where('farmLocationId').anyOf([...locIds]).toArray()
    const infraIds = new Set(infras.map(i => i.id))
    return db.enterpriseInstances.where('infrastructureId').anyOf([...infraIds]).count()
  }, [orgId]) ?? 0
}

interface Step3FormValues {
  entries: StockEntry[]
}

interface Step3Props {
  onComplete: (data: Step3FormValues) => void
}

function StockCard({
  index,
  infraName,
  enterpriseType,
  control,
  register,
  getValues,
  setValue,
  locked,
}: {
  index: number
  infraName: string
  enterpriseType: EnterpriseType
  control: any
  register: any
  getValues: any
  setValue: any
  locked: boolean
}) {
  const isActive = getValues(`entries.${index}.isActive`)
  const breedOptions = BREED_OPTIONS[enterpriseType] ?? []
  const stockLabel = STOCK_COUNT_LABEL[enterpriseType]
  const infraLabel = INFRA_SECTION_LABEL[ENTERPRISE_TO_INFRA_TYPE[enterpriseType]]

  return (
    <div className={`rounded-xl border p-4 space-y-3 transition-colors ${
      isActive ? 'border-primary-200 bg-primary-50/30' : 'border-gray-200 bg-gray-50'
    }`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl flex-shrink-0">{ENTERPRISE_ICONS[enterpriseType]}</span>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 text-sm leading-tight">{infraName}</p>
            <p className="text-xs text-gray-500">{infraLabel}</p>
          </div>
        </div>

        {/* Active toggle */}
        <Controller
          control={control}
          name={`entries.${index}.isActive`}
          render={({ field }) => (
            <label className={`flex items-center gap-2 flex-shrink-0 ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
              <span className="text-xs text-gray-500">Active</span>
              <div
                className={`relative w-10 h-6 rounded-full transition-colors ${
                  field.value ? 'bg-primary-500' : locked ? 'bg-gray-200' : 'bg-gray-300'
                }`}
                onClick={() => { if (!locked) field.onChange(!field.value) }}
              >
                {locked
                  ? <Lock size={11} className="absolute top-1.5 left-1.5 text-gray-400" />
                  : (
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      field.value ? 'translate-x-5' : 'translate-x-1'
                    }`} />
                  )}
              </div>
            </label>
          )}
        />
      </div>

      {locked && (
        <p className="text-xs text-amber-700">
          Free plan limit reached.{' '}
          <a href="/settings/subscription" className="font-semibold underline">Upgrade</a>{' '}
          to activate more production units now, or come back to this later.
        </p>
      )}

      {/* Active fields */}
      {isActive && (
        <>
          {/* Batch name */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              {ENTERPRISE_LABELS[enterpriseType]} Name
            </label>
            <input
              {...register(`entries.${index}.batchName`)}
              type="text"
              className="input-base text-sm"
              placeholder={`e.g. Batch 1`}
            />
          </div>

          {/* Start date */}
          <Controller
            control={control}
            name={`entries.${index}.startDate`}
            render={({ field }) => (
              <DatePickerInput
                label="Start Date"
                value={field.value}
                onChange={field.onChange}
                max={new Date().toISOString().split('T')[0]}
              />
            )}
          />

          {/* Stock count */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{stockLabel}</label>
            <input
              {...register(`entries.${index}.stockCount`)}
              type="number"
              inputMode="numeric"
              min="0"
              className="input-base text-sm"
              placeholder="0"
            />
          </div>

          {/* Breed / variety */}
          {breedOptions.length > 0 && (
            <Controller
              control={control}
              name={`entries.${index}.breedOrVariety`}
              render={({ field }) => {
                const isCustom = getValues(`entries.${index}.breedIsCustom`)
                const customText = getValues(`entries.${index}.breedCustomText`)
                return (
                  <SearchableSelect
                    label="Breed / Variety"
                    options={breedOptions}
                    value={isCustom ? 'other' : field.value}
                    customValue={customText}
                    placeholder="Select breed…"
                    onChange={(val, isOther, text) => {
                      setValue(`entries.${index}.breedIsCustom`, isOther)
                      setValue(`entries.${index}.breedCustomText`, text)
                      field.onChange(isOther ? 'other' : val)
                    }}
                  />
                )
              }}
            />
          )}
        </>
      )}
    </div>
  )
}

export const Step3CurrentStock = forwardRef<StepHandle, Step3Props>((props, ref) => {
  const { stockEntries, infrastructures } = useWizardStore()
  const tier = useSubscriptionStore(s => s.tier)
  const existingCount = useExistingEnterpriseCount()
  const maxEnterprises = TIERS[tier].limits.maxEnterprises
  const remaining = maxEnterprises === -1 ? Infinity : Math.max(0, maxEnterprises - existingCount)

  const form = useForm<Step3FormValues>({
    defaultValues: { entries: stockEntries },
  })

  const { fields } = useFieldArray({
    control: form.control,
    name: 'entries',
    keyName: 'fieldId',
  })

  const watchedEntries = form.watch('entries')
  const activeCount = watchedEntries?.filter(e => e.isActive).length ?? 0

  useImperativeHandle(ref, () => ({
    submit: () => form.handleSubmit(props.onComplete)(),
  }), [form.handleSubmit, props.onComplete])

  if (fields.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <p className="text-4xl mb-3">📦</p>
        <p className="text-gray-500 text-sm">
          No infrastructure added yet. Go back to Step 2 and add your houses, ponds, or fields.
        </p>
      </div>
    )
  }

  return (
    <div className="px-4 py-5">
      <p className="text-sm text-gray-500 mb-4">
        Toggle each unit active if it has animals or crops right now. You can add this later if you're not sure.
      </p>

      {Number.isFinite(remaining) && (
        <p className="mb-4 text-xs text-gray-400">
          {existingCount + activeCount} of {maxEnterprises} production units used on the {TIERS[tier].name} plan.
        </p>
      )}

      <div className="space-y-4">
        {fields.map((field, i) => {
          const infra = infrastructures.find(inf => inf.id === field.infraId)
          if (!infra) return null
          const isActive = watchedEntries?.[i]?.isActive
          const locked = !isActive && activeCount >= remaining
          return (
            <StockCard
              key={field.fieldId}
              index={i}
              infraName={infra.name}
              enterpriseType={infra.enterpriseType}
              control={form.control}
              register={form.register}
              getValues={form.getValues}
              setValue={form.setValue}
              locked={locked}
            />
          )
        })}
      </div>
    </div>
  )
})

Step3CurrentStock.displayName = 'Step3CurrentStock'
