'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type Account = { id: string; email: string }
const AccountContext = createContext<Account | null>(null)
export const useAccount = () => useContext(AccountContext)

export function AuthGate({children}:{children:ReactNode}) {
  const [user, setUser] = useState<Account | null>(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [signup, setSignup] = useState(false)
  const [forgot, setForgot] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    if (hash.get('error_description')) setMessage(hash.get('error_description') || 'This authentication link is invalid or expired.')
    fetch('/api/auth', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data) => {
        setUser(data.user)
        if (!data.configured) setMessage('Set SUPABASE_URL and SUPABASE_ANON_KEY in .env.local.')
        else if (data.error) setMessage(data.error)
      })
      .catch(() => setMessage('Unable to check session'))
      .finally(() => setLoading(false))
  }, [])

  async function submit() {
    setBusy(true)
    setMessage('')
    try {
      const action = forgot ? 'reset' : signup ? 'signup' : 'login'
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, email, password: forgot ? undefined : password }),
      })
      const data = await response.json()
      if (data.user) {
        setUser(data.user)
        setPassword('')
      } else setMessage(data.error || data.message || 'Unable to complete authentication')
    } catch {
      setMessage('Network error. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resend', email }),
      })
      const data = await response.json()
      setMessage(data.error || data.message || 'Verification email requested.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <main className="auth-screen"><section className="terminal-panel auth-card"><span className="eyebrow">EQUITYLENS</span><p>Checking secure session...</p></section></main>
  if (user) return <AccountContext.Provider value={user}>{children}</AccountContext.Provider>

  const passwordScore = [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length

  return (
    <main className="auth-screen">
      <section className="auth-visual" aria-hidden="true">
        <span className="eyebrow">MARKET INTELLIGENCE</span>
        <h1>One workspace.<br />Every market signal.</h1>
        <div className="auth-chart">
          <span /><span /><span /><span /><span /><span />
        </div>
      </section>
      <section className="terminal-panel auth-card">
        <span className="eyebrow">EQUITYLENS · SECURE WORKSPACE</span>
        <h2>{forgot ? 'Reset password' : signup ? 'Create account' : 'Welcome back'}</h2>
        <form className="auth-form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <label>Email address<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
          {!forgot && (
            <label>Password
              <span className="password-field">
                <input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
              </span>
            </label>
          )}
          {signup && !forgot && <div className="password-strength" aria-label={`Password strength ${passwordScore} of 4`}><span className={passwordScore >= 1 ? 'filled' : ''}/><span className={passwordScore >= 2 ? 'filled' : ''}/><span className={passwordScore >= 3 ? 'filled' : ''}/><span className={passwordScore >= 4 ? 'filled' : ''}/></div>}
          <button className="btn primary" disabled={busy}>{busy ? 'Please wait...' : forgot ? 'Send reset link' : signup ? 'Create account' : 'Sign in'}</button>
        </form>
        {message && <p className="auth-message" role="status">{message}</p>}
        <div className="auth-actions">
          {!forgot && <button type="button" onClick={() => { setForgot(true); setMessage('') }}>Forgot password?</button>}
          {signup && !forgot && <button type="button" onClick={() => void resend()} disabled={busy || !email}>Resend verification email</button>}
          {forgot
            ? <button type="button" onClick={() => { setForgot(false); setMessage('') }}>Back to sign in</button>
            : <button type="button" onClick={() => { setSignup((value) => !value); setForgot(false); setMessage('') }}>{signup ? 'Already registered? Sign in' : 'Create an account'}</button>}
        </div>
      </section>
    </main>
  )
}

export function AccountMenu(){const user=useAccount();return <button className="btn" title={user?.email} onClick={async()=>{const response=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});if(response.ok)window.location.assign('/');else window.alert('Sign out failed. Please retry.')}}>Sign out</button>}
