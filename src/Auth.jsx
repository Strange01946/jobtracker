import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import ThemeToggle from './ThemeToggle'
import Motivation from './Motivation'
import BrandMark from './BrandMark'

export default function Auth({ theme, onToggleTheme, recovery = false, onRecovered, onCancelRecovery, initialError = '', initialMode = 'login', onBack, onModeChange }) {
  const [subMode, setSubMode] = useState('')
  const mode = recovery ? 'recover' : subMode || initialMode
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(initialError)
  const [canResend, setCanResend] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const resetSubMode = () => setSubMode('')
    window.addEventListener('popstate', resetSubMode)
    return () => window.removeEventListener('popstate', resetSubMode)
  }, [])

  function switchMode(next) {
    setSubMode(next === 'login' || next === 'signup' ? '' : next)
    if (next === 'login' || next === 'signup') onModeChange?.(next)
    setPassword('')
    setConfirmPassword('')
    setVisible(false)
    setError('')
    setMessage('')
    setCanResend(false)
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setCanResend(false)
    if (mode === 'recover' && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      let result
      if (mode === 'signup') {
        result = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { emailRedirectTo: window.location.origin },
        })
        if (!result.error && !result.data.session) {
          setMessage('Check your email and open the confirmation link to finish creating your account.')
          setCanResend(true)
        }
      } else if (mode === 'forgot') {
        result = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        })
        if (!result.error) setMessage('If an account exists for this email, a password reset link has been sent.')
      } else if (mode === 'resend') {
        result = await supabase.auth.resend({
          type: 'signup', email: email.trim(),
          options: { emailRedirectTo: window.location.origin },
        })
        if (!result.error) setMessage('If confirmation is needed, a new email has been sent.')
      } else if (mode === 'recover') {
        result = await supabase.auth.updateUser({ password })
        if (!result.error) onRecovered()
      } else {
        result = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      }
      if (result.error) {
        if (mode === 'login' && result.error.code === 'email_not_confirmed') {
          setError('Confirm your email before logging in.')
          setCanResend(true)
        } else {
          setError(mode === 'login' ? 'Invalid email or password.' : result.error.message)
        }
      }
    } catch {
      setError('Could not complete the request. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function cancelRecovery() {
    setBusy(true)
    try {
      await onCancelRecovery()
    } catch (err) {
      setError(err.message || 'Could not close the reset session.')
    } finally {
      setBusy(false)
    }
  }

  async function loginWithGoogle() {
    setError('')
    setMessage('')
    setBusy(true)
    try {
      const { error: googleError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
      if (googleError) throw googleError
    } catch (err) {
      setError(err.message || 'Google login could not be started. Please try again.')
      setBusy(false)
    }
  }

  const needsPassword = mode === 'login' || mode === 'signup' || mode === 'recover'
  return (
    <div className="auth-page">
      <div className="auth-card">
        {onBack && <button type="button" className="landing-back" disabled={busy} onClick={onBack}>← Back to home</button>}
        <div className="auth-tools"><ThemeToggle theme={theme} onToggle={onToggleTheme} /></div>
        <div className="brand auth-brand">
          <BrandMark />
          <div><h1>Job Tracker</h1><p>Keep applications in one sheet</p></div>
        </div>
        {(mode === 'login' || mode === 'signup') && <div className="tabs">
          <button type="button" disabled={busy} className={mode === 'login' ? 'tab active' : 'tab'} onClick={() => switchMode('login')}>Log in</button>
          <button type="button" disabled={busy} className={mode === 'signup' ? 'tab active' : 'tab'} onClick={() => switchMode('signup')}>Create account</button>
        </div>}
        {(mode === 'login' || mode === 'signup') && <>
          <button type="button" className="google-login" disabled={busy} onClick={loginWithGoogle}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#4285F4" d="M43.6 24.5c0-1.5-.1-2.9-.4-4.3H24v8.1h11a9.4 9.4 0 0 1-4.1 6.1v5.1h6.6c3.9-3.6 6.1-8.7 6.1-15z" />
              <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.9-3.6-11.5-8.5H5.7v5.3A20.4 20.4 0 0 0 24 44z" />
              <path fill="#FBBC05" d="M12.5 27.4a12.2 12.2 0 0 1 0-7.8v-5.3H5.7a20 20 0 0 0 0 18.4z" />
              <path fill="#EA4335" d="M24 11.1c3 0 5.7 1 7.8 3l5.8-5.8A19.5 19.5 0 0 0 24 3 20.4 20.4 0 0 0 5.7 14.3l6.8 5.3c1.6-4.9 6.2-8.5 11.5-8.5z" />
            </svg>
            Continue with Google
          </button>
          <div className="auth-divider"><span>or continue with email</span></div>
        </>}
        {mode === 'forgot' && <h2 className="auth-heading">Reset password</h2>}
        {mode === 'resend' && <h2 className="auth-heading">Resend confirmation</h2>}
        {mode === 'recover' && <h2 className="auth-heading">Choose a new password</h2>}
        <form onSubmit={submit}>
          {mode !== 'recover' && <label>Email
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>}
          {needsPassword && <div>
            <label htmlFor="password">{mode === 'recover' ? 'New password' : 'Password'}</label>
            <div className="password-field">
              <input id="password" type={visible ? 'text' : 'password'} required
                minLength={mode === 'signup' || mode === 'recover' ? 8 : undefined}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="ghost" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'}</button>
            </div>
            {(mode === 'signup' || mode === 'recover') && <p className="hint">Use at least 8 characters.</p>}
          </div>}
          {mode === 'recover' && <label>Confirm new password
            <input type={visible ? 'text' : 'password'} autoComplete="new-password" required minLength={8}
              value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </label>}
          {error && <p className="error" role="alert">{error}</p>}
          {message && <p className="hint" role="status">{message}</p>}
          <button className="primary" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link'
              : mode === 'resend' ? 'Send confirmation' : mode === 'recover' ? 'Update password' : 'Log in'}
          </button>
          {mode === 'login' && <button type="button" className="ghost" disabled={busy} onClick={() => switchMode('forgot')}>Forgot password?</button>}
          {(mode === 'login' || mode === 'signup') && canResend &&
            <button type="button" className="ghost" disabled={busy} onClick={() => switchMode('resend')}>Resend confirmation</button>}
          {(mode === 'forgot' || mode === 'resend') &&
            <button type="button" className="ghost" disabled={busy} onClick={() => switchMode('login')}>Back to log in</button>}
          {mode === 'recover' && <button type="button" className="ghost" disabled={busy} onClick={cancelRecovery}>Cancel and log out</button>}
        </form>
        <Motivation compact />
      </div>
    </div>
  )
}
