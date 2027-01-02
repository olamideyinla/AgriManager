/**
 * AgriManagerX — verify-subscription-payment Edge Function
 *
 * Replaces the client's direct `supabase.from('subscriptions').upsert(...)`
 * after Paystack's onSuccess callback. That write path let ANY authenticated
 * org member (any role, not just owner/manager) set their own org's tier to
 * 'pro'/'x' directly via the Supabase client — the RLS policy only checked
 * organization_id, never whether a real payment happened. Migration 051 locks
 * subscriptions INSERT/UPDATE to service-role only; this function is now the
 * only way a subscription row gets written.
 *
 * Flow: client calls Paystack checkout (unchanged) -> gets a reference ->
 * calls this function with just that reference. Server-side:
 *   1. Resolve the caller's own org from their OWN JWT (never trust a
 *      client-supplied org id).
 *   2. Verify the transaction with Paystack's own API using the SECRET key
 *      (never exposed client-side) - confirms money actually moved.
 *   3. Cross-check the transaction's metadata.organization_id (set at
 *      checkout-initiation time, stored by Paystack, not re-suppliable by the
 *      client here) matches the caller's own org - prevents crediting a
 *      different org than the one that actually paid.
 *   4. Only then upserts the subscription row via the service-role client.
 *
 * Known scope reduction: doesn't re-verify the exact charged amount against
 * server-computed per-country/discount pricing - only that SOME real payment
 * succeeded for a plan/period Paystack itself recorded. Tightening that is a
 * reasonable follow-up, not required to close the "$0 self-upgrade" hole.
 *
 * Required secrets: PAYSTACK_SECRET_KEY, SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 * (the latter two are auto-injected by Supabase for every Edge Function).
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { withCors } from '../_shared/cors.ts'
import { getRequestId } from '../_shared/request-id.ts'

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json)
  } catch {
    return null
  }
}

interface VerifyRequest {
  reference: string
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, withCors())
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'POST only' }), withCors({ status: 405 }))
  }

  const requestId = getRequestId(req)
  const auth = req.headers.get('Authorization') ?? ''
  const token = auth.replace(/^Bearer\s+/i, '')
  const claims = decodeJwtPayload(token)
  const uid = claims?.sub as string | undefined
  if (!uid) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), withCors({ status: 401 }))
  }

  let body: VerifyRequest
  try {
    body = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), withCors({ status: 400 }))
  }
  if (!body.reference) {
    return new Response(JSON.stringify({ error: '"reference" is required' }), withCors({ status: 400 }))
  }

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false } },
    )

    // Resolve the caller's own org server-side - never trust client input for this.
    const { data: appUser, error: userErr } = await admin
      .from('app_users')
      .select('organization_id')
      .eq('id', uid)
      .single()
    if (userErr || !appUser) {
      return new Response(JSON.stringify({ error: 'User not found' }), withCors({ status: 404 }))
    }

    const paystackSecret = Deno.env.get('PAYSTACK_SECRET_KEY')
    if (!paystackSecret) {
      return new Response(JSON.stringify({ error: 'Payment verification not configured' }), withCors({ status: 500 }))
    }

    // A hung Paystack API call with no timeout would hang this whole function
    // indefinitely instead of failing fast with a clear, retriable error.
    const PAYSTACK_TIMEOUT_MS = 10_000
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), PAYSTACK_TIMEOUT_MS)

    let psRes: Response
    try {
      psRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(body.reference)}`,
        { headers: { Authorization: `Bearer ${paystackSecret}` }, signal: controller.signal },
      )
    } catch (fetchErr) {
      const timedOut = fetchErr instanceof Error && fetchErr.name === 'AbortError'
      return new Response(
        JSON.stringify({
          error: timedOut
            ? 'Payment verification timed out. Please try again — your payment reference is safe to re-check.'
            : 'Could not reach the payment verification service. Please try again.',
        }),
        withCors({ status: 504 }),
      )
    } finally {
      clearTimeout(timeoutId)
    }
    const psJson = await psRes.json()

    if (!psRes.ok || !psJson?.status || psJson.data?.status !== 'success') {
      console.warn(`[verify-subscription-payment:${requestId}] Paystack verify failed for ${body.reference}:`, psJson?.message)
      return new Response(JSON.stringify({ error: 'Payment could not be verified', detail: psJson?.message }), withCors({ status: 400 }))
    }

    const txn = psJson.data
    const metadata = txn.metadata ?? {}
    const plan = metadata.plan as string | undefined
    const period = metadata.period as string | undefined

    if (plan !== 'pro' && plan !== 'x') {
      console.warn(`[verify-subscription-payment:${requestId}] invalid plan "${plan}" in metadata for ${body.reference}`)
      return new Response(JSON.stringify({ error: 'Invalid plan in transaction metadata' }), withCors({ status: 400 }))
    }
    if (period !== 'monthly' && period !== 'annual') {
      console.warn(`[verify-subscription-payment:${requestId}] invalid period "${period}" in metadata for ${body.reference}`)
      return new Response(JSON.stringify({ error: 'Invalid billing period in transaction metadata' }), withCors({ status: 400 }))
    }
    if (metadata.organization_id !== appUser.organization_id) {
      console.warn(`[verify-subscription-payment:${requestId}] org mismatch: txn org ${metadata.organization_id} vs caller org ${appUser.organization_id}`)
      return new Response(JSON.stringify({ error: 'This payment does not belong to your organization' }), withCors({ status: 403 }))
    }
    if (!txn.amount || txn.amount <= 0) {
      console.warn(`[verify-subscription-payment:${requestId}] invalid amount ${txn.amount} for ${body.reference}`)
      return new Response(JSON.stringify({ error: 'Invalid payment amount' }), withCors({ status: 400 }))
    }

    // Idempotent: a retried client call with the same reference just confirms
    // the already-applied state instead of re-writing.
    const { data: existing } = await admin
      .from('subscriptions')
      .select('paystack_reference, tier, expires_at')
      .eq('organization_id', appUser.organization_id)
      .maybeSingle()

    if (existing?.paystack_reference === body.reference) {
      console.log(`[verify-subscription-payment:${requestId}] already applied for org ${appUser.organization_id}`)
      return new Response(JSON.stringify({ ok: true, tier: existing.tier, expiresAt: existing.expires_at, alreadyApplied: true }), withCors({ status: 200 }))
    }

    const now = new Date()
    const expiresAt = new Date(now)
    if (period === 'annual') expiresAt.setFullYear(expiresAt.getFullYear() + 1)
    else expiresAt.setMonth(expiresAt.getMonth() + 1)

    const { data: subRow, error: upsertErr } = await admin.from('subscriptions').upsert(
      {
        organization_id: appUser.organization_id,
        tier: plan,
        billing_period: period,
        expires_at: expiresAt.toISOString(),
        status: 'active',
        country_code: txn.currency ?? 'USD',
        paystack_reference: body.reference,
        updated_at: now.toISOString(),
      },
      { onConflict: 'organization_id' },
    ).select('id').single()
    if (upsertErr) throw upsertErr
    console.log(`[verify-subscription-payment:${requestId}] activated ${plan}/${period} for org ${appUser.organization_id}`)

    // Farmer referral program (migration 060): this is the one real, verified
    // payment event in the whole app — the only correct place to convert a
    // pending referral and create its commission. 'x' tier has no referral
    // plan_type to record against (see user_referrals' check constraint, which
    // mirrors the Partner program's pro-only PlanType) so only 'pro' qualifies.
    if (plan === 'pro') {
      const planType = period === 'annual' ? 'pro_annual' : 'pro_monthly'
      const paidAmount = txn.amount / 100 // Paystack amounts are in minor units

      try {
        const periodKey = now.toISOString().slice(0, 7) // 'YYYY-MM'

        const { data: referrals } = await admin
          .from('user_referrals')
          .select('id, status, referrer_user_id')
          .eq('referred_org_id', appUser.organization_id)

        for (const referral of referrals ?? []) {
          const commissionType = referral.status === 'signup' ? 'initial' : 'renewal'
          // 20% on the first qualifying subscription, 10% on every renewal thereafter.
          const rate = commissionType === 'initial' ? 0.20 : 0.10
          const commissionAmount = Math.round(paidAmount * rate * 100) / 100
          if (referral.status === 'signup') {
            await admin
              .from('user_referrals')
              .update({
                status: 'converted',
                plan_type: planType,
                subscription_amount: paidAmount,
                converted_at: now.toISOString(),
                updated_at: now.toISOString(),
              })
              .eq('id', referral.id)
          }
          await admin
            .from('user_referral_commissions')
            .upsert(
              {
                referrer_user_id: referral.referrer_user_id,
                referral_id: referral.id,
                period: periodKey,
                commission_type: commissionType,
                amount: commissionAmount,
                rate,
                status: 'pending',
              },
              { onConflict: 'referral_id,period', ignoreDuplicates: true },
            )
        }
        if (referrals?.length) {
          console.log(`[verify-subscription-payment:${requestId}] processed ${referrals.length} referral commission(s) for org ${appUser.organization_id}`)
        }
      } catch (referralErr) {
        // Never let referral bookkeeping block a real, already-verified payment.
        console.error(`[verify-subscription-payment:${requestId}] referral commission error (non-fatal):`, referralErr)
      }

      // Partner program (migration 063): mirrors the user_referrals block
      // above exactly — this was previously 100% manual (an admin had to
      // click "mark converted" by hand), and no renewal commission had ever
      // been created. ON CONFLICT (referral_id, period) DO NOTHING makes it
      // safe to run alongside the existing admin-manual path.
      try {
        const periodKey = now.toISOString().slice(0, 7)

        const { data: partnerReferrals } = await admin
          .from('partner_referrals')
          .select('id, status, partner_id')
          .eq('referred_org_id', appUser.organization_id)

        for (const referral of partnerReferrals ?? []) {
          const commissionType = referral.status === 'signup' ? 'initial' : 'renewal'

          if (referral.status === 'signup') {
            await admin
              .from('partner_referrals')
              .update({
                status: 'converted',
                plan_type: planType,
                subscription_amount: paidAmount,
                converted_at: now.toISOString(),
                updated_at: now.toISOString(),
              })
              .eq('id', referral.id)
          }

          // Volume bonus (migration 065): partner_bonus_rate() counts
          // already-converted referrals, so this must run AFTER the status
          // update above — by now this referral's own conversion (if any)
          // is already persisted and correctly included in the count.
          let rate = 0.10
          if (commissionType === 'initial') {
            const { data: bonusRate } = await admin.rpc('partner_bonus_rate', { p_partner_id: referral.partner_id })
            rate = 0.20 + (bonusRate ?? 0)
          }
          const commissionAmount = Math.round(paidAmount * rate * 100) / 100

          await admin
            .from('partner_commissions')
            .upsert(
              {
                partner_id: referral.partner_id,
                referral_id: referral.id,
                period: periodKey,
                commission_type: commissionType,
                amount: commissionAmount,
                rate,
                currency: txn.currency ?? 'NGN',
                transaction_reference: body.reference,
                subscription_id: subRow?.id ?? null,
                status: 'pending',
              },
              { onConflict: 'referral_id,period', ignoreDuplicates: true },
            )
        }
        if (partnerReferrals?.length) {
          console.log(`[verify-subscription-payment:${requestId}] processed ${partnerReferrals.length} partner commission(s) for org ${appUser.organization_id}`)
        }
      } catch (partnerErr) {
        console.error(`[verify-subscription-payment:${requestId}] partner commission error (non-fatal):`, partnerErr)
      }
    }

    return new Response(
      JSON.stringify({ ok: true, tier: plan, expiresAt: expiresAt.toISOString() }),
      withCors({ status: 200, headers: { 'Content-Type': 'application/json' } }),
    )
  } catch (err) {
    console.error(`[verify-subscription-payment:${requestId}] error:`, err)
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), withCors({
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    }))
  }
})
