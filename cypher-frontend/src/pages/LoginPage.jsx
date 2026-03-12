import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { authApi } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', totp_code: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [need2fa, setNeed2fa] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await authApi.login(form)
      login(data)
      // Route by role
      if (data.roles?.includes('Admin')) navigate('/admin')
      else if (data.roles?.includes('Organization')) navigate('/org')
      else navigate('/researcher')
    } catch (err) {
      const detail = err.response?.data?.detail
      if (detail === '2FA_REQUIRED') { setNeed2fa(true); setError('') }
      else setError(detail || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }} className="matrix-bg">
      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 420 }}>
        <div className="glass-card" style={{ padding: '2.5rem' }}>
          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🔐</div>
            <h1 className="gradient-text" style={{ fontSize: '1.5rem', fontWeight: 800 }}>{t('auth.login_title')}</h1>
            <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '0.25rem' }}>{t('auth.login_sub')}</p>
          </div>

          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1rem', color: '#f87171', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="form-label">{t('auth.email')}</label>
              <input className="form-input" type="email" value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className="form-label">{t('auth.password')}</label>
              <input className="form-input" type="password" value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>
            {need2fa && (
              <div>
                <label className="form-label">{t('auth.totp')}</label>
                <input className="form-input" type="text" placeholder="000000" maxLength={6}
                  value={form.totp_code} onChange={e => setForm({ ...form, totp_code: e.target.value })} />
              </div>
            )}
            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '0.5rem', width: '100%', justifyContent: 'center', padding: '0.75rem' }}>
              {loading ? '...' : t('auth.login_btn')}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem', color: '#64748b' }}>
            {t('auth.no_account')}{' '}
            <Link to="/register" style={{ color: '#00f5d4', textDecoration: 'none', fontWeight: 600 }}>{t('auth.register_link')}</Link>
          </p>

          {/* Demo credentials */}
          <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(0,245,212,0.04)', border: '1px solid rgba(0,245,212,0.1)', borderRadius: 8 }}>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.4rem', fontWeight: 600 }}>DEMO CREDENTIALS</p>
            <p style={{ fontSize: '0.8rem', color: '#94a3b8', fontFamily: 'Fira Code, monospace' }}>admin@cypher.io / (any password)</p>
            <p style={{ fontSize: '0.8rem', color: '#94a3b8', fontFamily: 'Fira Code, monospace' }}>researcher1@buglab.io / (any password)</p>
          </div>
        </div>
      </div>
    </div>
  )
}
