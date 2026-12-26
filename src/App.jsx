import { lazy, Suspense, useEffect, useState } from 'react'
import { authRedirectError, clearRecoveryPending, getRecoveryPending, supabase } from './supabase'
import Auth from './Auth'

import ThemeToggle from './ThemeToggle'
import ProfileName from './ProfileName'
import Landing from './Landing'
import BrandMark from './BrandMark'

const Sheet = lazy(() => import('./Sheet'))
const landingFragments = ['#top', '#features', '#how-it-works', '#resume-analysis', '#faq']

function accountView() {
  const view = new URLSearchParams(window.location.search).get('view')
  if (view === 'login' || view === 'signup' || view === 'dashboard') return view
  return landingFragments.includes(window.location.hash) ? 'explore' : 'home'
}

export default function App() {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)
  const [recovery, setRecovery] = useState(getRecoveryPending)
  const [authNotice, setAuthNotice] = useState('')
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const [view, setView] = useState(accountView)
  const [redirectError, setRedirectError] = useState(authRedirectError)
  const showLanding = view === 'explore' || (view === 'home' && !user)

  function navigate(next, replace = false) {
    const url = new URL(window.location.href)
    if (next === 'home') {
      url.searchParams.delete('view')
      url.searchParams.delete('analysis')
      if (redirectError) {
        url.searchParams.delete('error')
        url.searchParams.delete('error_code')
        url.searchParams.delete('error_description')
        url.hash = ''
        setRedirectError('')
      }
    } else {
      url.searchParams.set('view', next)
      url.hash = ''
    }
    window.history[replace ? 'replaceState' : 'pushState']({}, '', url)
    setView(next)
    if (next === 'home' || view === 'home') window.scrollTo(0, 0)
  }

  useEffect(() => {
    const onPopState = () => setView(accountView())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    const existing = document.querySelector('meta[name="robots"]')
    const tag = existing || document.createElement('meta')
    if (!existing) {
      tag.name = 'robots'
      document.head.appendChild(tag)
    }
    tag.content = user || (view !== 'home' && view !== 'explore') || redirectError ? 'noindex, follow' : 'index, follow'
    return () => { if (!existing) tag.remove() }
  }, [user, view, redirectError])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('jobtracker.theme', next) } catch { /* Storage may be unavailable. */ }
    setTheme(next)
  }

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      setReady(true)
      if (event === 'SIGNED_OUT' || !session) {
        clearRecoveryPending()
        setRecovery(false)
      } else if (event === 'PASSWORD_RECOVERY' || getRecoveryPending()) {
        setRecovery(true)
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (showLanding && !recovery && !redirectError && (ready || !supabase)) {
    return <Landing theme={theme} onToggleTheme={toggleTheme} onNavigate={navigate} />
  }
  if (!supabase) return (
    <main className="auth-page"><div className="auth-card">
      <h1>TrackMyJob setup</h1>
      <p>Add your Supabase URL and publishable key to <code>.env.local</code>, then restart the dev server. See README.md for setup.</p>
    </div></main>
  )
  if (!ready) return <p className="loading" role="status">Loading…</p>
  if (!user) return <Auth theme={theme} onToggleTheme={toggleTheme} initialError={redirectError}
    initialMode={view === 'signup' ? 'signup' : 'login'} onBack={() => navigate('home')}
    onModeChange={(mode) => navigate(mode, true)} />
  if (recovery) return <Auth key="recovery" theme={theme} onToggleTheme={toggleTheme} recovery
    onRecovered={() => {
      clearRecoveryPending()
      setRecovery(false)
      setAuthNotice('Password updated successfully.')
    }}
    onCancelRecovery={async () => {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) throw signOutError
      clearRecoveryPending()
      setRecovery(false)
    }} />

  async function signOut() {
    if (dirty && !window.confirm('You have unsaved changes. Log out and discard them?')) return
    const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
    if (signOutError) setError(signOutError.message)
    else {
      setDirty(false)
      setAuthNotice('')
      navigate('home', true)
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><BrandMark /><div><h1>TrackMyJob</h1><p>Applications sheet</p></div></div>
        <div className="header-tools">
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
        <div className="user-chip">
          <ProfileName key={user.id} user={user} onUpdated={setUser} />
          <button className="logout-button" type="button" onClick={signOut}>Log out</button>
        </div>
        </div>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {authNotice && <p className="hint sheet-message" role="status">{authNotice}</p>}
      <Suspense fallback={<p className="loading" role="status">Loading applications…</p>}>
        <Sheet key={user.id} userId={user.id} onDirtyChange={setDirty} />
      </Suspense>
    </div>
  )
}
