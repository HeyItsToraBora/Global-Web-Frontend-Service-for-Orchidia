import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { logout, staffLogin } from '../lib/api'
import { useSession } from '../lib/auth'
import { errorText, useI18n } from '../lib/i18n'

export default function Login() {
  const { t, toggle } = useI18n()
  const session = useSession()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (session && session.user.role !== 'guard') return <Navigate to="/" replace />

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const s = await staffLogin(username, password)
      if (!['super_admin', 'admin', 'accountant'].includes(s.user.role)) {
        await logout()
        setError(t.errors.forbidden)
      }
    } catch (err) {
      setError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <button type="button" className="link lang" onClick={toggle}>
        {t.language}
      </button>
      <form className="login-card" onSubmit={submit}>
        <div className="wordmark wordmark-large">
          <span className="wordmark-name">{t.appName}</span>
          <span className="wordmark-sub">{t.adminPortal}</span>
        </div>
        <label>
          {t.username}
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
        </label>
        <label>
          {t.password}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? t.signingIn : t.signIn}
        </button>
      </form>
      <div className="horizon" aria-hidden="true" />
    </div>
  )
}
