import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { authApi } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', full_name: '', username: '', phone_number: '', role: 'Researcher' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await authApi.register(form)
      // Auto-login after register
      const { data } = await authApi.login({ email: form.email, password: form.password })
      login(data)
      navigate(data.roles?.includes('Organization') ? '/org' : '/researcher')
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }} className="matrix-bg">
      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 460 }}>
        <div className="glass-card" style={{ padding: '2.5rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🛡️</div>
            <h1 className="gradient-text" style={{ fontSize: '1.5rem', fontWeight: 800 }}>{t('auth.register_title')}</h1>
            <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '0.25rem' }}>{t('auth.register_sub')}</p>
          </div>

          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1rem', color: '#f87171', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          {/* Role selection */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
            {['Researcher', 'Organization'].map(role => (
              <button key={role} type="button"
                onClick={() => setForm({ ...form, role })}
                style={{
                  padding: '0.85rem', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem', transition: 'all 0.2s',
                  background: form.role === role ? 'rgba(0,245,212,0.12)' : 'transparent',
                  border: form.role === role ? '1px solid rgba(0,245,212,0.5)' : '1px solid #1e2d3d',
                  color: form.role === role ? '#00f5d4' : '#94a3b8',
                }}>
                {role === 'Researcher' ? '🔍 ' : '🏢 '}
                {t(`auth.role_${role.toLowerCase()}`)}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label className="form-label">{t('auth.full_name')}</label>
                <input className="form-input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required />
              </div>
              <div>
                <label className="form-label">{t('auth.username')}</label>
                <input className="form-input" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
              </div>
            </div>
            <div>
              <label className="form-label">{t('auth.email')}</label>
              <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className="form-label">{t('auth.password')}</label>
              <input className="form-input" type="password" value={form.password} minLength={8} onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>
            <div>
              <label className="form-label">{t('auth.phone')}</label>
              <input className="form-input" type="tel" value={form.phone_number} onChange={e => setForm({ ...form, phone_number: e.target.value })} />
            </div>
            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '0.5rem', width: '100%', justifyContent: 'center', padding: '0.75rem' }}>
              {loading ? '...' : t('auth.register_btn')}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem', color: '#64748b' }}>
            {t('auth.have_account')}{' '}
            <Link to="/login" style={{ color: '#00f5d4', textDecoration: 'none', fontWeight: 600 }}>{t('auth.login_link')}</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
