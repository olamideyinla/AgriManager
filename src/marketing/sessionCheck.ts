/**
 * Lightweight "is there a logged-in session?" check for the marketing bundle —
 * reads the Supabase auth token straight from localStorage WITHOUT importing the
 * Supabase SDK (which would defeat the point of the bundle split). Supabase
 * persists its session under a key of the form `sb-<project-ref>-auth-token`.
 */
export function hasStoredSession(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && /^sb-.*-auth-token$/.test(key)) {
        const value = localStorage.getItem(key)
        if (value && value !== 'null' && value.length > 2) return true
      }
    }
  } catch {
    // localStorage can be unavailable (private mode / blocked) — treat as logged out.
  }
  return false
}
