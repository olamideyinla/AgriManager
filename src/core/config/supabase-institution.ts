import { createClient } from '@supabase/supabase-js'
import { env } from './env'

/**
 * Separate Supabase client for institution-portal authentication.
 * Uses a different storageKey so institution, partner, and farmer sessions
 * never collide in one browser.
 */
export const institutionSupabase = createClient(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    storageKey: 'agri-institution-auth',
    autoRefreshToken: true,
    persistSession: true,
    flowType: 'pkce',
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
})
