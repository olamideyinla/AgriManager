import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Session } from '@supabase/supabase-js'
import { institutionSupabase } from '../core/config/supabase-institution'
import type { Institution, InstitutionUser } from '../shared/types/institution'

interface InstitutionState {
  institution: Institution | null
  membership: InstitutionUser | null
  session: Session | null
  isLoading: boolean
  error: string | null
  hasInitialized: boolean

  initialize: () => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  joinWithInvite: (code: string, fullName: string, email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  clearError: () => void
}

function mapInstitutionRow(row: Record<string, unknown>): Institution {
  return {
    id:                 row.id as string,
    name:               row.name as string,
    category:           row.category as string | null,
    country:            row.country as string | null,
    website:            row.website as string | null,
    contactName:        row.contact_name as string | null,
    contactEmail:       row.contact_email as string | null,
    contactPhone:       row.contact_phone as string | null,
    verificationStatus: row.verification_status as Institution['verificationStatus'],
    accountStatus:      row.account_status as Institution['accountStatus'],
    createdAt:          row.created_at as string,
    updatedAt:          row.updated_at as string,
  }
}

function mapMembershipRow(row: Record<string, unknown>): InstitutionUser {
  return {
    id:            row.id as string,
    institutionId: row.institution_id as string,
    userId:        row.user_id as string,
    role:          row.role as InstitutionUser['role'],
    isActive:      row.is_active as boolean,
    createdAt:     row.created_at as string,
  }
}

async function fetchMembershipByUserId(
  userId: string
): Promise<{ institution: Institution; membership: InstitutionUser } | null> {
  const { data: membershipRow, error: membershipError } = await institutionSupabase
    .from('institution_users')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle()

  if (membershipError || !membershipRow) return null

  const { data: institutionRow, error: institutionError } = await institutionSupabase
    .from('institutions')
    .select('*')
    .eq('id', membershipRow.institution_id as string)
    .maybeSingle()

  if (institutionError || !institutionRow) return null

  return {
    institution: mapInstitutionRow(institutionRow as Record<string, unknown>),
    membership: mapMembershipRow(membershipRow as Record<string, unknown>),
  }
}

export const useInstitutionStore = create<InstitutionState>()(
  persist(
    (set, get) => ({
      institution: null,
      membership: null,
      session: null,
      isLoading: false,
      error: null,
      hasInitialized: false,

      initialize: async () => {
        if (get().hasInitialized) return
        set({ hasInitialized: true, isLoading: true })
        try {
          const { data: { session } } = await institutionSupabase.auth.getSession()
          if (session?.user) {
            const result = await fetchMembershipByUserId(session.user.id)
            set({ session, institution: result?.institution ?? null, membership: result?.membership ?? null, isLoading: false })
          } else {
            set({ session: null, institution: null, membership: null, isLoading: false })
          }
        } catch {
          set({ isLoading: false })
        }

        institutionSupabase.auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_OUT') {
            set({ session: null, institution: null, membership: null })
          } else if (event === 'TOKEN_REFRESHED' && session) {
            set({ session })
          }
        })
      },

      signIn: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          const { data, error } = await institutionSupabase.auth.signInWithPassword({ email, password })
          if (error) {
            set({ error: error.message, isLoading: false })
            return
          }
          const result = await fetchMembershipByUserId(data.user.id)
          if (!result) {
            await institutionSupabase.auth.signOut()
            set({ error: 'No institution account found for this email.', isLoading: false })
            return
          }
          set({ session: data.session, institution: result.institution, membership: result.membership, isLoading: false })
        } catch (e: unknown) {
          set({ error: (e as Error)?.message ?? 'Sign in failed', isLoading: false })
        }
      },

      joinWithInvite: async (code, fullName, email, password) => {
        set({ isLoading: true, error: null })
        try {
          const { data: signUpData, error: signUpError } = await institutionSupabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName } },
          })
          if (signUpError || !signUpData.user) {
            set({ error: signUpError?.message ?? 'Sign up failed', isLoading: false })
            return
          }

          const { error: redeemError } = await institutionSupabase.rpc('redeem_institution_invite', { p_code: code })
          if (redeemError) {
            set({ error: redeemError.message, isLoading: false })
            return
          }

          const result = await fetchMembershipByUserId(signUpData.user.id)
          set({ session: signUpData.session, institution: result?.institution ?? null, membership: result?.membership ?? null, isLoading: false })
        } catch (e: unknown) {
          set({ error: (e as Error)?.message ?? 'Could not redeem invite', isLoading: false })
        }
      },

      signOut: async () => {
        try { await institutionSupabase.auth.signOut() } catch { /* ignore */ }
        set({ session: null, institution: null, membership: null, error: null })
      },

      refresh: async () => {
        const { session } = get()
        if (!session?.user) return
        const result = await fetchMembershipByUserId(session.user.id)
        if (result) set({ institution: result.institution, membership: result.membership })
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'agri-institution-store',
      partialize: (s) => ({ institution: s.institution, membership: s.membership, session: s.session }),
    }
  )
)
