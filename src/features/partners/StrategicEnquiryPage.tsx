import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Loader2, CheckCircle, Globe2 } from 'lucide-react'
import { usePageMeta } from '../../shared/hooks/usePageMeta'
import { COUNTRY_OPTIONS } from '../../core/config/currencies'

const schema = z.object({
  organisationName:           z.string().min(2, 'Organisation name is required'),
  industry:                   z.string().min(2, 'Industry is required'),
  country:                    z.string().min(1, 'Select your country'),
  website:                    z.string().optional(),
  contactName:                z.string().min(2, 'Contact person is required'),
  contactPosition:            z.string().optional(),
  email:                      z.string().email('Enter a valid email'),
  phone:                      z.string().optional(),
  proposedPartnership:        z.string().min(30, 'Please describe the proposed collaboration (at least 30 characters)'),
  integrationRequirements:    z.string().optional(),
  distributionOpportunities:  z.string().optional(),
  commercialObjectives:       z.string().optional(),
})

type FormData = z.infer<typeof schema>

const COUNTRIES = COUNTRY_OPTIONS.filter(c => c.code !== 'DEFAULT').map(c => c.name)

function Field({ label, hint, error, children }: {
  label: string; hint?: string; error?: string; children: ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {hint && <span className="text-gray-400 font-normal ml-1">({hint})</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export default function StrategicEnquiryPage() {
  const navigate = useNavigate()
  usePageMeta('Strategic Partnerships — AgriManagerX', 'Explore distribution, integration, and co-marketing partnerships with AgriManagerX.')

  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setServerError(null)
    try {
      const { supabase } = await import('../../core/config/supabase')
      const { error } = await supabase.from('partner_enquiries').insert({
        category:                    'strategic',
        organisation_name:           data.organisationName,
        organisation_type:           data.industry,
        country:                     data.country,
        website:                     data.website || null,
        contact_name:                data.contactName,
        contact_position:            data.contactPosition || null,
        email:                       data.email,
        phone:                       data.phone || null,
        proposed_partnership:        data.proposedPartnership,
        integration_requirements:    data.integrationRequirements || null,
        distribution_opportunities:  data.distributionOpportunities || null,
        commercial_objectives:       data.commercialObjectives || null,
      })
      if (error) { setServerError(error.message); return }
      setSubmitted(true)
    } catch (e: unknown) {
      setServerError((e as Error)?.message ?? 'Something went wrong. Please try again.')
    }
  }

  if (submitted) {
    return (
      <div className="min-h-dvh bg-gradient-to-br from-primary-800 to-primary-950 flex items-center justify-center px-6">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={36} className="text-primary-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Enquiry Received</h1>
          <p className="text-gray-500 text-sm leading-relaxed mb-6">
            Thank you for your interest in a strategic partnership. Our team will review your enquiry and reach out directly — these collaborations are individually negotiated.
          </p>
          <button onClick={() => navigate('/partners')} className="btn-primary w-full">Back to Partner Program</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-gradient-to-br from-primary-800 to-primary-950 flex flex-col">
      <div className="px-4 pt-5 pb-2 flex items-center gap-3">
        <button onClick={() => navigate('/partners')} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <p className="text-white font-bold text-sm">AgriManagerX</p>
          <p className="text-primary-300 text-xs">Strategic Partnership Enquiry</p>
        </div>
      </div>

      <div className="flex-1 px-4 py-6">
        <div className="bg-white rounded-3xl shadow-2xl max-w-lg mx-auto overflow-hidden">
          <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0">
              <Globe2 size={20} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900 text-lg">Tell Us About the Collaboration</h2>
              <p className="text-xs text-gray-400 mt-0.5">Distribution, technology integration, co-marketing, and other commercial arrangements</p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-4">
            {serverError && (
              <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{serverError}</div>
            )}

            <Field label="Organisation Name" error={errors.organisationName?.message}>
              <input {...register('organisationName')} type="text" placeholder="Organisation name" className="input-base" autoFocus />
            </Field>

            <Field label="Industry" error={errors.industry?.message}>
              <input {...register('industry')} type="text" placeholder="e.g. Agtech, Distribution, Fintech" className="input-base" />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Country" error={errors.country?.message}>
                <select {...register('country')} className="input-base">
                  <option value="">Select…</option>
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Website" hint="optional">
                <input {...register('website')} type="text" placeholder="https://…" className="input-base" />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Contact Person" error={errors.contactName?.message}>
                <input {...register('contactName')} type="text" placeholder="Full name" className="input-base" />
              </Field>
              <Field label="Position" hint="optional">
                <input {...register('contactPosition')} type="text" placeholder="e.g. Head of Partnerships" className="input-base" />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Email" error={errors.email?.message}>
                <input {...register('email')} type="email" placeholder="you@company.com" className="input-base" />
              </Field>
              <Field label="Phone" hint="optional">
                <input {...register('phone')} type="tel" placeholder="+234 800 000 0000" className="input-base" />
              </Field>
            </div>

            <Field label="Proposed Collaboration" hint="min. 30 chars" error={errors.proposedPartnership?.message}>
              <textarea {...register('proposedPartnership')} rows={3} placeholder="What kind of strategic relationship are you proposing?" className="input-base resize-none" />
            </Field>

            <Field label="Integration Requirements" hint="optional">
              <textarea {...register('integrationRequirements')} rows={2} placeholder="Any technical integration needs?" className="input-base resize-none" />
            </Field>

            <Field label="Distribution Opportunities" hint="optional">
              <textarea {...register('distributionOpportunities')} rows={2} placeholder="Channels, regions, or networks you could bring" className="input-base resize-none" />
            </Field>

            <Field label="Commercial Objectives" hint="optional">
              <textarea {...register('commercialObjectives')} rows={2} placeholder="What outcomes matter most to your organisation?" className="input-base resize-none" />
            </Field>

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
              {isSubmitting ? <Loader2 size={20} className="animate-spin" /> : 'Submit Enquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
