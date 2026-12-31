import { create } from 'zustand'
import type { User, Session } from '@supabase/supabase-js'
import { supabase } from '../core/config/supabase'
import { env } from '../core/config/env'
import { db } from '../core/database/db'
import { seedInitialData } from '../core/database/seed'
import { cancelDebouncedPush } from '../core/sync/sync-triggers'
import { ensureOrgBootstrapped } from '../core/sync/org-bootstrap'
import { reconcilePhantomOrg, recoverRlsBlockedChain, recoverQuotaBlockedLocation } from '../core/sync/phantom-org-heal'
import { syncEngine } from '../core/sync/sync-engine'
import { toSupabaseRecord } from '../core/sync/table-config'
import { nowIso } from '../shared/types/base'
import { newRequestId } from '../shared/utils/request-id'
import type { AppUser, UserRole } from '../shared/types'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SignUpParams {
  email?: string
  phone: string
  password: string
  fullName: string
  farmName: string
  country?: string
}

interface AuthState {
  user: User | null
  appUser: AppUser | null
  session: Session | null
  isLoading: boolean
  isAuthenticated: boolean
  hasInitialized: boolean
  error: string | null
  /** True when the session ended because the refresh token stopped working
   *  (expired/revoked), not because the user chose to sign out — lets the
   *  sign-in screen show "Your session expired" instead of silently landing
   *  there with no explanation. Cleared by signOut() and by any new sign-in
   *  attempt. */
  sessionExpired: boolean
  /** Non-null when the owner is previewing another team member's perspective. */
  viewingAs: AppUser | null

  initialize: () => Promise<void>
  signUp: (params: SignUpParams) => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signInWithPhone: (phone: string) => Promise<void>
  verifyOtp: (phone: string, otp: string) => Promise<void>
  /** Redeem an invite: authenticates with phone+code, validates invite, seeds local DB. */
  acceptInvite: (phone: string, inviteCode: string) => Promise<void>
  signOut: () => Promise<void>
  updateProfile: (updates: Partial<Pick<AppUser, 'fullName' | 'phone' | 'email'>>) => Promise<void>
  clearError: () => void
  setViewingAs: (member: AppUser | null) => void
}

// ── Helpers ───────────────────────────────────────────────────────────────────

// Supabase fires the same 'SIGNED_OUT' event whether signOut() was called
// deliberately or the refresh token just stopped working — this is the only
// way to tell those two apart from inside the listener below.
let intentionalSignOut = false

function mapError(msg: string): string {
  if (/invalid.*(login|credentials)|invalid_grant/i.test(msg))
    return 'Incorrect email or password'
  if (/not confirmed/i.test(msg))
    return 'Please confirm your email address first'
  if (/already registered|already exists/i.test(msg))
    return 'An account already exists with this contact. Try signing in instead.'
  if (/password.*(at least|too short)|weak password/i.test(msg))
    return 'Password must be at least 6 characters'
  if (/otp.*invalid|token.*invalid|token.*expired/i.test(msg))
    return 'Invalid or expired code. Please request a new one.'
  if (/rate.?limit|too many/i.test(msg))
    return 'Too many attempts. Please wait a few minutes and try again.'
  if (/network|fetch failed|connection refused/i.test(msg))
    return 'Connection error. Please check your internet and try again.'
  return msg
}

async function loadAppUser(userId: string): Promise<AppUser | null> {
  try {
    return (await db.appUsers.get(userId)) ?? null
  } catch (e) {
    console.warn('[loadAppUser] IndexedDB error for userId:', userId, e)
    return null
  }
}

/**
 * Creates the owner's org + profile on the server (if needed) and, when it does,
 * kicks off a sync so the "Sync error" clears immediately. Non-fatal: a failure
 * (e.g. offline, or the RPC not yet deployed) never blocks authentication — it's
 * retried on the next sign-in / app load. Called from every path that
 * establishes a session (sign-up, email sign-in, OTP verify, session restore).
 */
async function bootstrapAndSync(userId: string): Promise<void> {
  try {
    // First, heal a phantom org if this device has one (local org id ≠ the real
    // server org id → its data is RLS-rejected and trapped locally). Re-keys the
    // local data onto the real org and re-queues it so the next sync lands it.
    const heal = await reconcilePhantomOrg(userId).catch(() => ({ healed: false as const }))
    if (heal.healed) {
      console.warn(`[auth] healed phantom org ${heal.from} → ${heal.to} (${heal.rekeyed} rows re-keyed)`)
      const fresh = await loadAppUser(userId)
      if (fresh) useAuthStore.setState({ appUser: fresh })
      syncEngine.fullSync().catch(console.error)
      return
    }
    // Recover enterprises/records the server rejects (42501) because their farm
    // chain never fully reached the server — re-queue the whole chain so the
    // foundation re-pushes first and the dependent rows then pass.
    const chain = await recoverRlsBlockedChain(userId).catch(() => ({ recovered: false as const }))
    if (chain.recovered) {
      console.warn(`[auth] re-queued RLS-blocked farm chain (${chain.requeued} rows)`)
      syncEngine.fullSync().catch(console.error)
      return
    }
    // Merge a farm location permanently stuck behind the free-tier quota (P0001)
    // into the org's existing synced location — see phantom-org-heal.ts for why
    // this duplicate exists in the first place.
    const quota = await recoverQuotaBlockedLocation(userId).catch(() => ({ recovered: false as const }))
    if (quota.recovered) {
      console.warn(`[auth] merged quota-blocked duplicate farm location (${quota.requeued} rows re-queued)`)
      syncEngine.fullSync().catch(console.error)
      return
    }
    if (await ensureOrgBootstrapped(userId)) {
      syncEngine.fullSync().catch(console.error)
    }
  } catch (e) {
    console.error('[auth] org bootstrap failed:', e)
  }
}

/**
 * Resolve an owner's profile on a device that has none locally yet (fresh device,
 * reinstall, or after "Clear Local Data").
 *
 * A RETURNING user already has an app_users row on the server, so RLS resolves and
 * a pull brings down their REAL organization, profile, farm locations, etc. Only
 * when the server genuinely has no profile for them (a brand-new signup) do we seed
 * a fresh organization.
 *
 * This prevents the long-standing bug where seedInitialData() minted a NEW org id
 * for a returning user, creating a phantom local org whose rows can never sync —
 * every push fails the RLS WITH CHECK (organization_id = get_user_org_id()),
 * surfacing as a persistent "Sync error" (observed on farm_locations).
 */
export async function resolveOwnerProfile(params: {
  userId: string
  email: string
  fullName: string
  orgName?: string
  country?: string
}): Promise<AppUser | null> {
  let appUser = await loadAppUser(params.userId)
  if (appUser) return appUser

  // Returning user on a fresh device → pull their existing server data first.
  // (Their server app_users row lets get_user_org_id() resolve, so pulls return
  // the real org/profile/locations.) Resilient + non-fatal if offline.
  let failedTables: string[] = []
  try { failedTables = (await syncEngine.pullChanges()) ?? [] } catch { /* transient — fall through below */ }
  appUser = await loadAppUser(params.userId)
  if (appUser) return appUser

  // A pull failure on one of the identity-chain tables means we genuinely
  // don't know whether a server profile exists — it does NOT mean "confirmed
  // no profile". Seeding here anyway created a real, observed bug: a device
  // whose appUsers pull failed transiently (e.g. a network blip — normal for
  // this app's rural-farm users) would silently get a brand-new duplicate
  // "My Farm" org alongside the owner's real one. Bail out inconclusive
  // instead of seeding; the next app load / sign-in retries the pull.
  const IDENTITY_CHAIN_TABLES = ['appUsers', 'organizations', 'farmLocations']
  if (failedTables.some((t) => IDENTITY_CHAIN_TABLES.includes(t))) {
    return null
  }

  // No server profile → genuinely new owner. Seed a fresh organization.
  try {
    await seedInitialData({
      userId: params.userId,
      email: params.email,
      fullName: params.fullName,
      orgName: params.orgName ?? 'My Farm',
      country: params.country,
    })
  } catch { /* records may already exist */ }
  return loadAppUser(params.userId)
}

/** Best-effort, fire-and-forget — the function is self-idempotent (welcomed_at),
 *  so a dropped call just means no welcome email this time, nothing breaks. */
function triggerWelcomeEmail(accessToken: string): void {
  const requestId = newRequestId()
  fetch(`${env.supabaseUrl}/functions/v1/send-welcome-email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Request-Id': requestId,
    },
    body: '{}',
  }).catch(e => console.warn(`[auth] send-welcome-email (${requestId}) failed:`, e))
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  appUser: null,
  session: null,
  isLoading: true, // true until initialize() finishes
  isAuthenticated: false,
  hasInitialized: false,
  error: null,
  sessionExpired: false,
  viewingAs: null,

  initialize: async () => {
    if (get().hasInitialized) return
    set({ hasInitialized: true })

    try {
      // getSession() reads from localStorage — works offline
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        let appUser = await loadAppUser(session.user.id)
        const isWorkerAccount = session.user.email?.endsWith('@agrimanager.app') ?? false
        if (!appUser && !isWorkerAccount) {
          appUser = await resolveOwnerProfile({
            userId: session.user.id,
            email: session.user.email ?? '',
            fullName: session.user.user_metadata?.full_name ?? '',
          })
        }
        set({ session, user: session.user, appUser, isAuthenticated: !!appUser, isLoading: false })
        // Self-heal already-signed-in owners whose org never bootstrapped
        // (e.g. signed up via OTP before this fix). Idempotent and non-fatal.
        if (appUser) await bootstrapAndSync(session.user.id)
      } else {
        set({ isLoading: false })
      }
    } catch {
      set({ isLoading: false })
    }

    // Watch for external changes: token refresh, sign-out from another tab
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        set({
          session: null, user: null, appUser: null, isAuthenticated: false,
          sessionExpired: !intentionalSignOut,
        })
      } else if (event === 'TOKEN_REFRESHED' && session) {
        set({ session })
      } else if (event === 'USER_UPDATED' && session?.user) {
        const appUser = await loadAppUser(session.user.id)
        set({ session, user: session.user, appUser })
      }
    })
  },

  signUp: async (params) => {
    set({ isLoading: true, error: null })
    try {
      const credentials = params.email
        ? { email: params.email, password: params.password }
        : { phone: params.phone, password: params.password }

      const { data, error } = await supabase.auth.signUp({
        ...credentials,
        options: { data: { full_name: params.fullName, phone: params.phone } },
      })

      if (error) { set({ error: mapError(error.message), isLoading: false }); return }
      if (!data.user) { set({ error: 'Sign up failed. Please try again.', isLoading: false }); return }

      await seedInitialData({
        userId: data.user.id,
        email: params.email ?? '',
        fullName: params.fullName,
        orgName: params.farmName,
        country: params.country,
      })

      const appUser = await loadAppUser(data.user.id)

      if (data.session) {
        // Create org + owner profile server-side via the bootstrap RPC (bypasses
        // the RLS chicken-and-egg), then sync. Non-fatal.
        await bootstrapAndSync(data.user.id)
        triggerWelcomeEmail(data.session.access_token)
        set({ session: data.session, user: data.user, appUser, isAuthenticated: true, isLoading: false })
      } else {
        // No session yet (e.g. email confirmation required) — bootstrap runs on
        // first sign-in instead.
        set({ isLoading: false })
      }
    } catch (e: any) {
      set({ error: mapError(e?.message ?? 'Sign up failed'), isLoading: false })
    }
  },

  signInWithEmail: async (email, password) => {
    set({ isLoading: true, error: null, sessionExpired: false })
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) { set({ error: mapError(error.message), isLoading: false }); return }
      let appUser = await loadAppUser(data.user.id)
      const isWorkerAccount = (data.user.email ?? email).endsWith('@agrimanager.app')
      if (!appUser && !isWorkerAccount) {
        appUser = await resolveOwnerProfile({
          userId: data.user.id,
          email: data.user.email ?? email,
          fullName: data.user.user_metadata?.full_name ?? '',
        })
      }
      // Idempotent: completes the server bootstrap for an owner whose sign-up
      // couldn't (e.g. email confirmation); a no-op once already synced.
      if (appUser) await bootstrapAndSync(data.user.id)
      set({ session: data.session, user: data.user, appUser, isAuthenticated: !!appUser, isLoading: false })
    } catch (e: any) {
      set({ error: mapError(e?.message ?? 'Sign in failed'), isLoading: false })
    }
  },

  signInWithPhone: async (phone) => {
    set({ isLoading: true, error: null, sessionExpired: false })
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone })
      if (error) { set({ error: mapError(error.message), isLoading: false }); return }
      set({ isLoading: false })
    } catch (e: any) {
      set({ error: mapError(e?.message ?? 'Failed to send code'), isLoading: false })
    }
  },

  verifyOtp: async (phone, otp) => {
    set({ isLoading: true, error: null, sessionExpired: false })
    try {
      const { data, error } = await supabase.auth.verifyOtp({ phone, token: otp, type: 'sms' })
      if (error) { set({ error: mapError(error.message), isLoading: false }); return }
      if (!data.user || !data.session) {
        set({ error: 'Verification failed. Please try again.', isLoading: false }); return
      }

      let appUser = await loadAppUser(data.user.id)
      if (!appUser) {
        appUser = await resolveOwnerProfile({
          userId: data.user.id,
          email: data.user.email ?? '',
          fullName: data.user.user_metadata?.full_name ?? 'Farm User',
        })
      }

      // Phone OTP is a primary sign-up/sign-in path — bootstrap the owner's org
      // on the server here too (idempotent, non-fatal), or it never syncs.
      if (appUser) await bootstrapAndSync(data.user.id)

      set({ session: data.session, user: data.user, appUser, isAuthenticated: true, isLoading: false })
    } catch (e: any) {
      set({ error: mapError(e?.message ?? 'Verification failed'), isLoading: false })
    }
  },

  acceptInvite: async (phone, inviteCode) => {
    set({ isLoading: true, error: null })
    try {
      const normPhone = phone.startsWith('+') ? phone : `+${phone}`
      const code = inviteCode.toUpperCase().trim()

      // ── Call Edge Function ─────────────────────────────────────────────────
      // The worker-auth function uses the Supabase admin API (service role key)
      // to create accounts with email_confirm: true, completely bypassing the
      // "Confirm email" setting in the Supabase project. It handles:
      //   • invite lookup + phone verification (server-side)
      //   • returning workers (sign-in) vs new workers (admin createUser → sign-in)
      //   • redeemed-invite guards
      const requestId = newRequestId()
      const { data, error: fnErr } = await supabase.functions.invoke('worker-auth', {
        body: { phone: normPhone, inviteCode: code },
        headers: { 'X-Request-Id': requestId },
      })

      if (fnErr || !data || data.error) {
        // data?.error = business-logic message from Edge Function (shown as-is)
        // fnErr?.message = network/SDK error (mapped to a friendly string)
        const msg = data?.error ?? mapError(fnErr?.message ?? 'Failed to authenticate. Please check your details.')
        console.warn(`[auth] worker-auth (${requestId}) failed:`, fnErr ?? data?.error)
        set({ error: msg, isLoading: false })
        return
      }

      const { session: rawSession, invite } = data as {
        session: { access_token: string; refresh_token: string }
        user: User
        invite: Record<string, unknown>
      }

      // ── Persist session to the Supabase client (localStorage + auth state) ──
      const { data: sessionData, error: setErr } = await supabase.auth.setSession({
        access_token:  rawSession.access_token,
        refresh_token: rawSession.refresh_token,
      })
      if (setErr || !sessionData.session) {
        set({ error: 'Could not save session. Please try again.', isLoading: false })
        return
      }

      const session = sessionData.session
      const userId  = session.user.id

      // ── Returning worker: already set up on this device ──────────────────
      const existingUser = await loadAppUser(userId)
      if (existingUser) {
        if (existingUser.syncStatus !== 'synced') {
          try {
            await supabase
              .from('app_users')
              .upsert([toSupabaseRecord(existingUser as unknown as Record<string, unknown>)], { onConflict: 'id' })
            await db.appUsers.update(userId, { syncStatus: 'synced' as const })
            existingUser.syncStatus = 'synced'
          } catch { /* non-fatal */ }
        }
        set({ session, user: session.user, appUser: existingUser, isAuthenticated: true, isLoading: false })
        return
      }

      // ── New worker / new device: seed local DB from invite data ──────────
      const ts = nowIso()

      await db.transaction('rw', [db.organizations, db.appUsers], async () => {
        try {
          await db.organizations.add({
            id:                invite.organization_id as string,
            name:              invite.org_name as string,
            currency:          (invite.org_currency as string) || 'USD',
            defaultUnitSystem: 'metric',
            syncStatus:        'pending',
            createdAt:         ts,
            updatedAt:         ts,
          })
        } catch { /* org may already exist on this device */ }

        await db.appUsers.put({
          id:                          userId,
          organizationId:              invite.organization_id as string,
          fullName:                    invite.full_name as string,
          phone:                       invite.phone as string,
          email:                       (invite.email as string) || undefined,
          role:                        invite.role as UserRole,
          assignedFarmLocationIds:     (invite.assigned_farm_location_ids as string[]) || [],
          assignedInfrastructureIds:   (invite.assigned_infrastructure_ids as string[]) || [],
          isActive:                    true,
          syncStatus:                  'pending',
          createdAt:                   ts,
          updatedAt:                   ts,
        })
      })

      // Mark invite as redeemed (idempotent — only update if not already done)
      await supabase
        .from('team_invites')
        .update({ redeemed_at: ts, redeemed_by: userId })
        .eq('invite_code', code)
        .is('redeemed_at', null)

      // Push the worker's AppUser to Supabase BEFORE pulling org data.
      // Every RLS policy calls get_user_org_id() which does:
      //   SELECT organization_id FROM app_users WHERE id = auth.uid()
      // Until this record exists in Supabase, every pull query returns empty.
      try {
        const workerAppUser = await db.appUsers.get(userId)
        if (workerAppUser) {
          await supabase
            .from('app_users')
            .upsert([toSupabaseRecord(workerAppUser as unknown as Record<string, unknown>)], { onConflict: 'id' })
          await db.appUsers.update(userId, { syncStatus: 'synced' as const })
        }
      } catch { /* non-fatal */ }

      // Pull all org data — enterprises, infrastructure, farm locations etc.
      await syncEngine.pullChanges().catch(() => { /* non-fatal — will retry on next sync */ })

      const appUser = await loadAppUser(userId)
      set({ session, user: session.user, appUser, isAuthenticated: true, isLoading: false })
    } catch (e: any) {
      set({ error: mapError(e?.message ?? 'Failed to redeem invite'), isLoading: false })
    }
  },

  signOut: async () => {
    intentionalSignOut = true
    cancelDebouncedPush()
    try { await supabase.auth.signOut() } catch { /* ignore */ }
    set({ session: null, user: null, appUser: null, isAuthenticated: false, error: null, sessionExpired: false })
    intentionalSignOut = false
  },

  updateProfile: async (updates) => {
    const { appUser } = get()
    if (!appUser) return
    set({ error: null })
    try {
      const updated: AppUser = { ...appUser, ...updates, updatedAt: nowIso(), syncStatus: 'pending' }
      await db.appUsers.put(updated)
      set({ appUser: updated })
      await supabase.auth.updateUser({
        data: { full_name: updated.fullName, phone: updated.phone },
      })
    } catch (e: any) {
      set({ error: mapError(e?.message ?? 'Profile update failed') })
    }
  },

  clearError: () => set({ error: null }),

  setViewingAs: (member) => set({ viewingAs: member }),
}))
