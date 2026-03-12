import { useState, useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { reportsApi, walletApi, programsApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import SeverityBadge from '../components/SeverityBadge'

// ── Sidebar Layout ────────────────────────────────────────────────────────────
function ResearcherSidebar() {
  const { t } = useTranslation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const items = [
    { label: t('nav.reports'), icon: '📋', to: '/researcher/reports' },
    { label: 'Submit Report', icon: '➕', to: '/researcher/submit' },
    { label: t('nav.wallet'), icon: '💰', to: '/researcher/wallet' },
    { label: t('nav.profile'), icon: '👤', to: '/researcher/profile' },
  ]
  return (
    <aside style={{ width: 220, background: 'var(--bg-surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '1.5rem 0.75rem', minHeight: '100vh', flexShrink: 0 }}>
      <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem', paddingInlineStart: '0.5rem' }}>
        <span style={{ fontSize: 20 }}>🔐</span>
        <span className="gradient-text" style={{ fontWeight: 900 }}>CYPHER</span>
      </Link>
      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {items.map(item => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <span>{item.icon}</span> {item.label}
          </NavLink>
        ))}
      </nav>
      <button onClick={() => { logout(); navigate('/') }} className="btn-danger" style={{ width: '100%', justifyContent: 'center' }}>
        {t('nav.logout')}
      </button>
    </aside>
  )
}

// ── Submit Report Page ────────────────────────────────────────────────────────
function SubmitReportPage() {
  const { t } = useTranslation()
  const [programs, setPrograms] = useState([])
  const [form, setForm] = useState({ program_id: '', title: '', overview: '', bug_title: '', bug_type: 'XSS', bug_description: '', reproduction_steps: '', reported_severity: 'MEDIUM', affected_component: '' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const BUG_TYPES = ['XSS', 'SQLi', 'SSRF', 'RCE', 'IDOR', 'AuthBypass', 'PathTraversal', 'XXE', 'OpenRedirect', 'Deserialization', 'Other']

  useEffect(() => {
    programsApi.list({ visibility: 'PUBLIC', limit: 50 }).then(({ data }) => setPrograms(data)).catch(() => {})
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data } = await reportsApi.submit(form)
      setResult(data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Submission failed')
    } finally {
      setLoading(false)
    }
  }

  if (result) return (
    <div style={{ padding: '2rem' }}>
      <div className="glass-card" style={{ padding: '2rem', maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
        <h2 style={{ fontWeight: 800, marginBottom: '0.5rem' }}>Report Submitted!</h2>
        <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>Our AI analyzed your report immediately.</p>
        {result.ai_analysis && (
          <div style={{ background: 'rgba(0,245,212,0.05)', border: '1px solid rgba(0,245,212,0.2)', borderRadius: 10, padding: '1.25rem', textAlign: 'start' }}>
            <div style={{ fontSize: '0.75rem', color: '#00f5d4', fontWeight: 700, letterSpacing: '0.1em', marginBottom: '0.75rem' }}>🤖 AI TRIAGE RESULT</div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
              <div><span style={{ color: '#64748b', fontSize: '0.8rem' }}>Severity: </span><SeverityBadge severity={result.ai_analysis.severity} /></div>
              <div><span style={{ color: '#64748b', fontSize: '0.8rem' }}>CVSS: </span><span style={{ fontWeight: 700, color: '#fbbf24' }}>{result.ai_analysis.cvss}</span></div>
              <div><span style={{ color: '#64748b', fontSize: '0.8rem' }}>Duplicate: </span><span style={{ color: result.ai_analysis.duplicate ? '#f87171' : '#4ade80' }}>{result.ai_analysis.duplicate ? 'Yes' : 'No'}</span></div>
            </div>
            <p style={{ fontSize: '0.875rem', color: '#94a3b8', lineHeight: 1.7 }}>{result.ai_analysis.notes}</p>
          </div>
        )}
        <button className="btn-ghost" onClick={() => setResult(null)} style={{ marginTop: '1.5rem' }}>Submit Another Report</button>
      </div>
    </div>
  )

  return (
    <div style={{ padding: '2rem', maxWidth: 700 }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.4rem' }}>{t('reports.submit_title')}</h1>
      <p style={{ color: '#64748b', marginBottom: '2rem' }}>Fill in all details for accurate AI triage</p>
      {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1rem', color: '#f87171' }}>{error}</div>}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div>
          <label className="form-label">Program *</label>
          <select className="form-input" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })} required>
            <option value="">Select a program...</option>
            {programs.map(p => <option key={p.program_id} value={p.program_id}>{p.title}</option>)}
          </select>
        </div>
        <div><label className="form-label">{t('reports.report_title')} *</label><input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
        <div><label className="form-label">{t('reports.overview')} *</label><textarea className="form-input" rows={3} value={form.overview} onChange={e => setForm({ ...form, overview: e.target.value })} required /></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label className="form-label">{t('reports.bug_type')}</label>
            <select className="form-input" value={form.bug_type} onChange={e => setForm({ ...form, bug_type: e.target.value })}>
              {BUG_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">{t('reports.severity')}</label>
            <select className="form-input" value={form.reported_severity} onChange={e => setForm({ ...form, reported_severity: e.target.value })}>
              {['NONE', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div><label className="form-label">{t('reports.bug_title')} *</label><input className="form-input" value={form.bug_title} onChange={e => setForm({ ...form, bug_title: e.target.value })} required /></div>
        <div><label className="form-label">{t('reports.bug_description')} *</label><textarea className="form-input" rows={5} value={form.bug_description} onChange={e => setForm({ ...form, bug_description: e.target.value })} required /></div>
        <div><label className="form-label">{t('reports.reproduction')}</label><textarea className="form-input" rows={4} value={form.reproduction_steps} onChange={e => setForm({ ...form, reproduction_steps: e.target.value })} /></div>
        <div><label className="form-label">{t('reports.component')}</label><input className="form-input" value={form.affected_component} onChange={e => setForm({ ...form, affected_component: e.target.value })} /></div>
        <button type="submit" className="btn-primary" disabled={loading} style={{ padding: '0.85rem', justifyContent: 'center' }}>
          {loading ? '🤖 Analyzing...' : `🚀 ${t('reports.submit_btn')}`}
        </button>
      </form>
    </div>
  )
}

// ── My Reports Page ────────────────────────────────────────────────────────────
function MyReportsPage() {
  const { t } = useTranslation()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    reportsApi.list().then(({ data }) => setReports(data)).catch(() => {}).finally(() => setLoading(false))
  }, [])
  return (
    <div style={{ padding: '2rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>{t('reports.title')}</h1>
      {loading ? <p style={{ color: '#64748b' }}>Loading...</p> : (
        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <table className="data-table">
            <thead><tr><th>Title</th><th>Status</th><th>Program</th><th>Submitted</th></tr></thead>
            <tbody>
              {reports.map(r => (
                <tr key={r.report_id}>
                  <td><Link to={`/researcher/reports/${r.report_id}`} style={{ color: '#00f5d4', textDecoration: 'none' }}>{r.title}</Link></td>
                  <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                  <td style={{ color: '#64748b', fontSize: '0.8rem' }}>{r.program_id?.slice(0, 8)}...</td>
                  <td style={{ color: '#64748b', fontSize: '0.8rem' }}>{r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              {reports.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>No reports yet</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Wallet Page ──────────────────────────────────────────────────────────────
function WalletPage() {
  const { t } = useTranslation()
  const [balance, setBalance] = useState(null)
  const [withdrawals, setWithdrawals] = useState([])
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('BANK_TRANSFER')
  const [msg, setMsg] = useState('')
  useEffect(() => {
    walletApi.balance().then(({ data }) => setBalance(data)).catch(() => {})
    walletApi.withdrawals().then(({ data }) => setWithdrawals(data)).catch(() => {})
  }, [])
  const handleWithdraw = async (e) => {
    e.preventDefault()
    try {
      await walletApi.requestWithdrawal({ amount: parseFloat(amount), method })
      setMsg('Withdrawal requested!')
      setAmount('')
      const { data } = await walletApi.balance()
      setBalance(data)
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Error')
    }
  }
  return (
    <div style={{ padding: '2rem', maxWidth: 700 }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>{t('wallet.title')}</h1>
      <div className="glass-card animate-pulse-glow" style={{ padding: '2rem', marginBottom: '1.5rem', textAlign: 'center' }}>
        <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '0.5rem' }}>{t('wallet.balance')}</div>
        <div className="gradient-text" style={{ fontSize: '3rem', fontWeight: 900 }}>${balance?.balance?.toFixed(2) ?? '—'}</div>
        <div style={{ color: '#64748b', fontSize: '0.85rem' }}>{balance?.currency || 'USD'}</div>
      </div>
      <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>{t('wallet.withdraw')}</h3>
        {msg && <div style={{ color: '#4ade80', marginBottom: '0.75rem', fontSize: '0.875rem' }}>{msg}</div>}
        <form onSubmit={handleWithdraw} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.75rem', alignItems: 'flex-end' }}>
          <div><label className="form-label">{t('wallet.amount')}</label><input className="form-input" type="number" min="10" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required /></div>
          <div><label className="form-label">{t('wallet.method')}</label>
            <select className="form-input" value={method} onChange={e => setMethod(e.target.value)}>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="PAYPAL">PayPal</option>
              <option value="CRYPTO">Crypto</option>
            </select>
          </div>
          <button type="submit" className="btn-primary" style={{ padding: '0.65rem 1.2rem' }}>Withdraw</button>
        </form>
      </div>
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>{t('wallet.history')}</div>
        <table className="data-table">
          <thead><tr><th>Amount</th><th>Method</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            {withdrawals.map(w => (
              <tr key={w.withdrawal_id}>
                <td style={{ color: '#fbbf24', fontWeight: 600 }}>${w.amount?.toFixed(2)}</td>
                <td style={{ color: '#64748b', fontSize: '0.8rem' }}>{w.method}</td>
                <td><span className={`badge badge-${w.status}`}>{w.status}</span></td>
                <td style={{ color: '#64748b', fontSize: '0.8rem' }}>{new Date(w.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
            {withdrawals.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: '1.5rem' }}>No withdrawals yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Researcher Dashboard Layout ────────────────────────────────────────────────
export default function ResearcherDashboard() {
  const { user } = useAuth()
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <ResearcherSidebar />
      <main style={{ flex: 1, background: 'var(--bg-base)', overflowY: 'auto' }}>
        <Outlet />
      </main>
    </div>
  )
}

export { SubmitReportPage, MyReportsPage, WalletPage }
