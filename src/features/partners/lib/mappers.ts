import type { PartnerReferral, PartnerCommission, PartnerPayout } from '../../../shared/types/partner'

/**
 * Explicit snake_case → camelCase row mappers, matching the style already
 * used in partner-store.ts's mapPartnerRow. Needed because partnerSupabase
 * queries select raw DB rows and several portal pages previously cast them
 * straight to these camelCase types with no mapping — every camelCase field
 * silently read as undefined at runtime.
 */

export function mapPartnerReferralRow(row: Record<string, unknown>): PartnerReferral {
  return {
    id:                 row.id as string,
    partnerId:          row.partner_id as string,
    referredOrgId:      row.referred_org_id as string | null,
    referredEmail:      row.referred_email as string | null,
    status:             row.status as PartnerReferral['status'],
    planType:           row.plan_type as PartnerReferral['planType'],
    subscriptionAmount: row.subscription_amount as number | null,
    convertedAt:        row.converted_at as string | null,
    createdAt:          row.created_at as string,
  }
}

export function mapPartnerCommissionRow(row: Record<string, unknown>): PartnerCommission {
  return {
    id:                   row.id as string,
    partnerId:            row.partner_id as string,
    referralId:           row.referral_id as string,
    period:               row.period as string,
    commissionType:       row.commission_type as PartnerCommission['commissionType'],
    amount:               row.amount as number,
    rate:                 row.rate as number,
    currency:             (row.currency as string) ?? 'NGN',
    transactionReference: row.transaction_reference as string | null,
    subscriptionId:       row.subscription_id as string | null,
    status:               row.status as PartnerCommission['status'],
    paidAt:               row.paid_at as string | null,
    createdAt:            row.created_at as string,
    sourceCommissionId:   row.source_commission_id as string | null,
  }
}

export function mapPartnerPayoutRow(row: Record<string, unknown>): PartnerPayout {
  return {
    id:               row.id as string,
    partnerId:        row.partner_id as string,
    period:           row.period as string,
    totalAmount:      row.total_amount as number,
    currency:         (row.currency as string) ?? 'NGN',
    payoutCurrency:   row.payout_currency as string | null,
    exchangeRate:     row.exchange_rate as number | null,
    commissionIds:    (row.commission_ids as string[]) ?? [],
    status:           row.status as PartnerPayout['status'],
    paymentReference: row.payment_reference as string | null,
    requestedAt:      row.requested_at as string,
    paidAt:           row.paid_at as string | null,
  }
}
