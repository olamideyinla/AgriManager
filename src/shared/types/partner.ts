export type PartnerStatus   = 'pending' | 'approved' | 'suspended' | 'rejected'
export type PartnerTier     = 'standard' | 'silver' | 'gold'
export type PartnerCategory = 'individual' | 'business'

export interface PartnerRepresentative {
  name: string
  email: string
  phone?: string
}

export type EnquiryCategory = 'institutional' | 'strategic'
export type EnquiryStatus   = 'new' | 'contacted' | 'closed'

export interface PartnerEnquiry {
  id: string
  category: EnquiryCategory
  organisationName: string
  organisationType?: string | null
  country: string
  website?: string | null
  contactName: string
  contactPosition?: string | null
  email: string
  phone?: string | null
  networkSize?: string | null
  proposedPartnership: string
  expectedScale?: string | null
  integrationRequirements?: string | null
  distributionOpportunities?: string | null
  commercialObjectives?: string | null
  status: EnquiryStatus
  createdAt: string
  updatedAt: string
}

export type AgreementStatus = 'draft' | 'negotiating' | 'awaiting_approval' | 'active' | 'expired' | 'suspended' | 'terminated'

export interface DocumentReference {
  label: string
  url: string
}

export interface PartnerAgreement {
  id: string
  enquiryId?: string | null
  category: EnquiryCategory
  organisationName: string
  country: string
  contactName?: string | null
  contactEmail?: string | null
  startDate?: string | null
  endDate?: string | null
  commercialTerms?: string | null
  commissionStructure?: string | null
  subscriptionArrangement?: string | null
  volumeCommitment?: string | null
  paymentArrangement?: string | null
  documentReferences: DocumentReference[]
  reviewDate?: string | null
  status: AgreementStatus
  notes?: string | null
  createdAt: string
  updatedAt: string
}

export type CommissionStatus = 'pending' | 'approved' | 'paid'
export type ReferralStatus   = 'signup' | 'trial' | 'converted' | 'churned'
export type PlanType         = 'pro_monthly' | 'pro_annual'
export type PayoutStatus     = 'requested' | 'processing' | 'paid' | 'rejected'

export interface Partner {
  id: string
  userId: string
  fullName: string
  email: string
  phone?: string | null
  country: string
  territory?: string | null
  referralCode?: string | null
  status: PartnerStatus
  tier: PartnerTier
  notes?: string | null
  paymentMethod?: string | null
  paymentDetails?: string | null
  createdAt: string
  updatedAt: string
  partnerType: 'standard' | 'super'
  parentPartnerId?: string | null
  recruitmentCode?: string | null
  recruitedByCode?: string | null
  partnerCategory: PartnerCategory
  businessName?: string | null
  businessWebsite?: string | null
  businessCategory?: string | null
  operatingLocations?: string | null
  representatives: PartnerRepresentative[]
}

export interface PartnerReferral {
  id: string
  partnerId: string
  referredOrgId?: string | null
  referredEmail?: string | null
  status: ReferralStatus
  planType?: PlanType | null
  subscriptionAmount?: number | null   // actual amount paid — commission = this × rate
  convertedAt?: string | null
  createdAt: string
}

export interface PartnerCommission {
  id: string
  partnerId: string
  referralId: string
  period: string        // e.g. '2026-04'
  commissionType: 'initial' | 'renewal' | 'override'
  amount: number
  rate: number
  currency: string
  transactionReference?: string | null
  subscriptionId?: string | null
  status: CommissionStatus
  paidAt?: string | null
  createdAt: string
  sourceCommissionId?: string | null
}

export interface PartnerPayout {
  id: string
  partnerId: string
  period: string
  totalAmount: number
  currency: string
  payoutCurrency?: string | null
  exchangeRate?: number | null
  commissionIds: string[]
  status: PayoutStatus
  paymentReference?: string | null
  requestedAt: string
  paidAt?: string | null
}
