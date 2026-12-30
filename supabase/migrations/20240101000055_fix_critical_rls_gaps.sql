-- ── Migration 055: fix 3 Critical findings from the production-readiness audit ──
-- See docs/audits/security-audit.md (C1-C3) and docs/audits/remediation-plan.md
-- (items 1-3) for full evidence, reproduction, and rationale. Summary:
--
-- C1. team_invites had two `anon`-role SELECT policies with `USING (true)` —
--     anonymous, unauthenticated reads of the ENTIRE table, including live
--     redeemable invite_code values and PII (name/phone/email). Verified via a
--     live, read-only, unauthenticated GET returning all rows. Confirmed via
--     code review that NO legitimate client flow needs this: worker-auth
--     (supabase/functions/worker-auth/index.ts) does its own invite lookup
--     using the SERVICE ROLE key (bypasses RLS entirely), and the only other
--     client reads of this table (MemberDetailPage.tsx, auth-store.ts's
--     redeemed-mark UPDATE) are already `authenticated`-role and covered by
--     separate, correctly-scoped policies (`invite_select`, `invite_update`,
--     "org members can read own invites"). Dropping the anon policies removes
--     the vulnerability with zero functional impact.
--
-- C2. partners_update_own had no WITH CHECK at all, so ANY authenticated
--     partner could update ANY column on their own row — including
--     `partner_type`, letting them self-promote to 'super' (unlocking
--     visibility into sub-partners' data via super_partner_view_subpartners).
--     Confirmed via code review that no legitimate self-service UPDATE flow
--     exists for this table at all today (the only two `.from('partners')
--     .update(...)` call sites in the whole codebase are both admin-only pages
--     already covered by the separate `admin_partners_all` policy) — so this
--     fix can safely lock down every admin-governed column without breaking
--     any shipped feature, while still leaving room for a future self-service
--     profile-edit feature (name/contact/payment details) to use this policy
--     as originally intended.
--
-- C3. partner_payouts_insert_own only restricted partner_id ownership — a
--     partner could INSERT a row with status='paid' and an arbitrary
--     total_amount directly, fabricating proof of a payout that never
--     happened (no server-side verification at all). Confirmed via code
--     review that the one real client call site (PartnerEarningsPage.tsx)
--     already always sends status:'requested' — so restricting INSERT to
--     that value has zero functional impact on the real request-a-payout
--     flow. Status transitions to processing/paid/rejected already happen
--     exclusively through admin-only code (AdminPartnerDetailPage.tsx's
--     markPayoutPaid), covered by the separate `admin_partner_payouts_all`
--     policy, untouched by this change.

-- ── C1: team_invites ─────────────────────────────────────────────────────────
drop policy if exists "anon invite lookup" on public.team_invites;
drop policy if exists "anon_invite_lookup" on public.team_invites;

-- ── C2: partners ─────────────────────────────────────────────────────────────
drop policy if exists "partners_update_own" on public.partners;
create policy "partners_update_own" on public.partners
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and status             is not distinct from (select p2.status             from public.partners p2 where p2.id = partners.id)
    and tier               is not distinct from (select p2.tier               from public.partners p2 where p2.id = partners.id)
    and partner_type       is not distinct from (select p2.partner_type       from public.partners p2 where p2.id = partners.id)
    and parent_partner_id  is not distinct from (select p2.parent_partner_id  from public.partners p2 where p2.id = partners.id)
    and referral_code      is not distinct from (select p2.referral_code      from public.partners p2 where p2.id = partners.id)
    and recruitment_code   is not distinct from (select p2.recruitment_code   from public.partners p2 where p2.id = partners.id)
    and recruited_by_code  is not distinct from (select p2.recruited_by_code  from public.partners p2 where p2.id = partners.id)
  );

-- ── C3: partner_payouts ──────────────────────────────────────────────────────
drop policy if exists "partner_payouts_insert_own" on public.partner_payouts;
create policy "partner_payouts_insert_own" on public.partner_payouts
  for insert
  to authenticated
  with check (
    status = 'requested'
    and partner_id in (select id from public.partners where user_id = auth.uid())
  );
