import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Capture link errors before the auth client processes the URL fragment.
const fragment = new URLSearchParams(window.location.hash.slice(1))
const query = new URLSearchParams(window.location.search)
export const authRedirectError = fragment.has('error') || query.has('error')
  ? 'Sign-in could not be completed. Try again or request a new email link.' : ''

let recoveryPending = false
try { recoveryPending = sessionStorage.getItem('jobtracker.recovery') === '1' } catch { /* Storage may be unavailable. */ }

export function getRecoveryPending() {
  return recoveryPending
}

export function clearRecoveryPending() {
  recoveryPending = false
  try { sessionStorage.removeItem('jobtracker.recovery') } catch { /* Storage may be unavailable. */ }
}

export const supabase = url && key ? createClient(url, key) : null

// Subscribe immediately so a recovery event is captured even before React mounts.
supabase?.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') {
    recoveryPending = true
    try { sessionStorage.setItem('jobtracker.recovery', '1') } catch { /* Storage may be unavailable. */ }
  }
  if (event === 'SIGNED_OUT') clearRecoveryPending()
})
