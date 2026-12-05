import { useEffect, useState, type ReactNode } from 'react'
import { hasStoredSession } from './sessionCheck'

/**
 * Marketing-bundle replacement for the app's GuestRoute on "/": if a logged-in
 * session is detected in localStorage, send the user to the app (/dashboard),
 * which is served by the full app bundle. Otherwise render the marketing page.
 * A full-page navigation is intentional — it hands off to the app shell/bundle.
 */
export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const [redirecting] = useState(() => hasStoredSession())

  useEffect(() => {
    if (redirecting) window.location.replace('/dashboard')
  }, [redirecting])

  if (redirecting) return null
  return <>{children}</>
}
