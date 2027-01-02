export type InstitutionVerificationStatus = 'pending' | 'verified' | 'rejected'
export type InstitutionAccountStatus = 'active' | 'suspended'
export type InstitutionUserRole = 'owner' | 'staff'
export type EntitlementTier = 'pro' | 'x'
export type EntitlementStatus = 'pending_consent' | 'active' | 'expired' | 'cancelled' | 'suspended' | 'declined'
export type ProgrammeStatus = 'draft' | 'active' | 'completed' | 'cancelled'
export type CohortStatus = 'planned' | 'active' | 'completed' | 'cancelled'
export type FieldOfficerAssignmentStatus = 'pending_consent' | 'active' | 'declined' | 'revoked'
export type InstitutionInvoiceStatus = 'issued' | 'paid' | 'cancelled'

export interface Institution {
  id: string
  name: string
  category?: string | null
  country?: string | null
  website?: string | null
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  verificationStatus: InstitutionVerificationStatus
  accountStatus: InstitutionAccountStatus
  createdAt: string
  updatedAt: string
}

export interface InstitutionUser {
  id: string
  institutionId: string
  userId: string
  role: InstitutionUserRole
  isActive: boolean
  createdAt: string
  email?: string | null
  fullName?: string | null
}

export interface InstitutionInvite {
  id: string
  inviteCode: string
  institutionId: string
  role: InstitutionUserRole
  email?: string | null
  createdAt: string
  expiresAt: string
  redeemedAt?: string | null
}

export interface SponsoredEntitlement {
  id: string
  institutionId: string
  organizationId: string
  tier: EntitlementTier
  status: EntitlementStatus
  startsAt: string
  expiresAt?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  organizationName?: string | null
  institutionName?: string | null
  invitedAt?: string | null
  inviteExpiresAt?: string | null
  respondedAt?: string | null
  cohortId?: string | null
  cohortName?: string | null
  programmeName?: string | null
}

export interface InstitutionProgramme {
  id: string
  institutionId: string
  name: string
  description?: string | null
  status: ProgrammeStatus
  startDate?: string | null
  endDate?: string | null
  createdAt: string
  updatedAt: string
}

export interface InstitutionCohort {
  id: string
  institutionId: string
  programmeId: string
  name: string
  description?: string | null
  status: CohortStatus
  targetFarmerCount?: number | null
  startDate?: string | null
  endDate?: string | null
  createdAt: string
  updatedAt: string
}

export interface FieldOfficerAssignment {
  id: string
  institutionId: string
  fieldOfficerUserId: string
  organizationId: string
  status: FieldOfficerAssignmentStatus
  invitedAt: string
  inviteExpiresAt: string
  respondedAt?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  organizationName?: string | null
  fieldOfficerName?: string | null
  fieldOfficerEmail?: string | null
}

export interface FieldOfficerAccessLogEntry {
  id: string
  organizationId: string
  fieldOfficerUserId: string
  institutionId: string
  action: string
  accessedAt: string
  fieldOfficerName?: string | null
  institutionName?: string | null
}

export interface FarmProductionRow {
  enterpriseId: string
  enterpriseName: string
  enterpriseType: string
  initialStockCount: number
  currentStockCount: number
  mortalityCount: number | null
  mortalityPct: number | null
  outputLabel: string | null
  outputValue: number | null
  outputUnit: string | null
}

export interface CohortProductionRow extends FarmProductionRow {
  organizationId: string
  organizationName: string
}

export interface InstitutionInvoiceLineItem {
  id: string
  invoiceId: string
  institutionId: string
  sponsoredEntitlementId?: string | null
  organizationName: string
  tier: EntitlementTier
  activeDays: number
  dailyRate: number
  amount: number
  createdAt: string
}

export interface InstitutionInvoice {
  id: string
  institutionId: string
  periodStart: string
  periodEnd: string
  currency: string
  totalAmount: number
  status: InstitutionInvoiceStatus
  paymentReference?: string | null
  notes?: string | null
  issuedAt: string
  paidAt?: string | null
  createdAt: string
  updatedAt: string
  lineItems?: InstitutionInvoiceLineItem[]
}
