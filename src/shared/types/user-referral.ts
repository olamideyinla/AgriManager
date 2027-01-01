// Farmer-to-farmer referral program (migration 060) — deliberately parallel to,
// not shared with, the Partner program's tables/types (see partner.ts). Every
// signed-up farmer gets an auto-issued referral_code and can earn a commission
// when someone they refer upgrades to Pro.
//
// Field names here match the raw Supabase (snake_case) columns directly, rather
// than a camelCase mapping layer — the Partner portal pages cast raw query
// results straight to camelCase types without actually transforming them
// (several fields there are silently undefined as a result); these types avoid
// that bug by just describing what a plain `.select('*')` really returns.

export type UserReferralStatus = 'signup' | 'converted' | 'churned'
export type UserReferralPlanType = 'pro_monthly' | 'pro_annual'
export type UserReferralCommissionStatus = 'pending' | 'approved' | 'paid'
export type UserReferralPayoutStatus = 'requested' | 'processing' | 'paid' | 'rejected'

export interface UserReferral {
  id: string
  referrer_user_id: string
  referred_org_id: string | null
  referred_email: string | null
  status: UserReferralStatus
  plan_type: UserReferralPlanType | null
  subscription_amount: number | null
  converted_at: string | null
  created_at: string
  updated_at: string
}

export interface UserReferralCommission {
  id: string
  referrer_user_id: string
  referral_id: string
  period: string // 'YYYY-MM'
  commission_type: 'initial' | 'renewal'
  amount: number
  rate: number
  status: UserReferralCommissionStatus
  paid_at: string | null
  created_at: string
}

export interface UserReferralPayout {
  id: string
  referrer_user_id: string
  period: string
  total_amount: number
  commission_ids: string[]
  status: UserReferralPayoutStatus
  payment_reference: string | null
  requested_at: string
  paid_at: string | null
}
