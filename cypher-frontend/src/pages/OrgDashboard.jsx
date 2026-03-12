import { useState, useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { programsApi, reportsApi, paymentsApi, orgsApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import SeverityBadge from '../components/SeverityBadge'

function OrgSidebar() {
  const { t } = useTranslation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const items = [
    { label: 'Programs', icon: '📁', to: '/org/programs' },
    { label: 'Create Program', icon: '➕', to: '/org/programs/new' },
    { label: 'Reports', icon: '📝', to: '/org/reports' },
    { label: t('nav.payments'), icon: '💳', to: '/org/payments' },
  ]
  return (
    <aside style={{ width: 220, background: 'var(--bg-surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '1.5rem 0.75rem', minHeight: '100vh', flexShrink: 0 }}>
      <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem', paddingInlineStart: '0.5rem' }}>
        <span style={{ fontSize: 20 }}>🏢</span>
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
        Logout
      </button>
    </aside>
  )
}

function OrgProgramsPage() {
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    programsApi.list({ limit: 50 }).then(({ data }) => setPrograms(data)).catch(() => {}).finally(() => setLoading(false))
  }, [])
  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>My Programs</h1>
        <Link to="/org/programs/new" className="btn-primary">+ Create Program</Link>
      </div>
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <table className="data-table">
          <thead><tr><th>Title</th><th>Status</th><th>Visibility</th><th>Created</th></tr></thead>
          <tbody>
            {programs.map(p => (
              <tr key={p.program_id}>
                <td style={{ fontWeight: 500 }}>{p.title}</td>
                <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                <td style={{ color: '#64748b', fontSize: '0.85rem' }}>{p.visibility}</td>
                <td style={{ color: '#64748b', fontSize: '0.85rem' }}>{new Date(p.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
            {programs.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>No programs yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CreateProgramPage() {
  const navigate = useNavigate()
  const [orgs, setOrgs] = useState([])
  const [form, setForm] = useState({ title: '', description: '', status: 'DRAFT', visibility: 'PUBLIC', organization_id: '' })
  const [error, setError] = useState('')
  useEffect(() => {
    orgsApi.list().then(({ data }) => setOrgs(data)).catch(() => {})
  }, [])
  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await programsApi.create(form)
      navigate('/org/programs')
    } catch (err) {
      setError(err.response?.data?.detail || 'Error')
    }
  }
  return (
    <div style={{ padding: '2rem', maxWidth: 600 }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>Create Program</h1>
      {error && <div style={{ color: '#f87171', marginBottom: '1rem' }}>{error}</div>}
      <form onSubmit={handleSubmit} className="glass-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <div><label className="form-label">Organization *</label>
          <select className="form-input" value={form.organization_id} onChange={e => setForm({ ...form, organization_id: e.target.value })} required>
            <option value="">Select organization...</option>
            {orgs.map(o => <option key={o.organization_id} value={o.organization_id}>{o.name}</option>)}
          </select>
        </div>
        <div><label className="form-label">Title *</label><input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
        <div><label className="form-label">Description</label><textarea className="form-input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div><label className="form-label">Status</label>
            <select className="form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="DRAFT">DRAFT</option><option value="ACTIVE">ACTIVE</option>
            </select>
          </div>
          <div><label className="form-label">Visibility</label>
            <select className="form-input" value={form.visibility} onChange={e => setForm({ ...form, visibility: e.target.value })}>
              <option value="PUBLIC">PUBLIC</option><option value="PRIVATE">PRIVATE</option>
            </select>
          </div>
        </div>
        <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '0.8rem' }}>Create Program →</button>
      </form>
    </div>
  )
}

function OrgReportsPage() {
  const [reports, setReports] = useState([])
  useEffect(() => {
    reportsApi.list({ limit: 50 }).then(({ data }) => setReports(data)).catch(() => {})
  }, [])
  return (
    <div style={{ padding: '2rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>Submitted Reports</h1>
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <table className="data-table">
          <thead><tr><th>Title</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead>
          <tbody>
            {reports.map(r => (
              <tr key={r.report_id}>
                <td style={{ fontWeight: 500 }}>{r.title}</td>
                <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                <td style={{ color: '#64748b', fontSize: '0.8rem' }}>{r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : '—'}</td>
                <td>
                  <button onClick={() => reportsApi.accept(r.report_id).then(() => window.location.reload())}
                    style={{ fontSize: '0.75rem', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 4, padding: '0.2rem 0.6rem', color: '#4ade80', cursor: 'pointer', marginInlineEnd: '0.4rem' }}>
                    Accept
                  </button>
                </td>
              </tr>
            ))}
            {reports.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>No reports</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function OrgPaymentsPage() {
  const [orgs, setOrgs] = useState([])
  const [form, setForm] = useState({ organization_id: '', amount: '', currency: 'USD' })
  const [result, setResult] = useState(null)
  useEffect(() => { orgsApi.list().then(({ data }) => setOrgs(data)).catch(() => {}) }, [])
  const handleDeposit = async (e) => {
    e.preventDefault()
    try {
      const { data } = await paymentsApi.deposit({ ...form, amount: parseFloat(form.amount) })
      setResult(data)
    } catch (err) {
      alert(err.response?.data?.detail || 'Error')
    }
  }
  return (
    <div style={{ padding: '2rem', maxWidth: 600 }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>Deposit Funds</h1>
      <div className="glass-card" style={{ padding: '1.75rem' }}>
        {result ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>✅</div>
            <h3 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Deposit Successful!</h3>
            {result.checkout_url ? (
              <a href={result.checkout_url} className="btn-primary" style={{ display: 'inline-flex', marginTop: '1rem', textDecoration: 'none' }}>Pay with Stripe →</a>
            ) : (
              <p style={{ color: '#4ade80' }}>Mode: {result.mode} — Invoice created successfully</p>
            )}
            <button className="btn-ghost" onClick={() => setResult(null)} style={{ display: 'block', margin: '1rem auto 0' }}>Make another deposit</button>
          </div>
        ) : (
          <form onSubmit={handleDeposit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div><label className="form-label">Organization *</label>
              <select className="form-input" value={form.organization_id} onChange={e => setForm({ ...form, organization_id: e.target.value })} required>
                <option value="">Select...</option>
                {orgs.map(o => <option key={o.organization_id} value={o.organization_id}>{o.name}</option>)}
              </select>
            </div>
            <div><label className="form-label">Amount (USD) *</label><input className="form-input" type="number" min="10" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required /></div>
            <button type="submit" className="btn-primary" style={{ justifyContent: 'center', padding: '0.8rem' }}>💳 Deposit Funds</button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function OrgDashboard() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <OrgSidebar />
      <main style={{ flex: 1, background: 'var(--bg-base)', overflowY: 'auto' }}>
        <Outlet />
      </main>
    </div>
  )
}

export { OrgProgramsPage, CreateProgramPage, OrgReportsPage, OrgPaymentsPage }
