import { useState, useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { adminApi, walletApi } from '../services/api'
import { useAuth } from '../context/AuthContext'

function AdminSidebar() {
  const { t } = useTranslation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const items = [
    { label: t('admin.dashboard'), icon: '📊', to: '/admin' },
    { label: t('admin.users'), icon: '👥', to: '/admin/users' },
    { label: t('admin.audit_logs'), icon: '📋', to: '/admin/audit' },
    { label: t('admin.withdrawals'), icon: '💸', to: '/admin/withdrawals' },
    { label: t('admin.disputes'), icon: '⚖️', to: '/admin/disputes' },
    { label: t('admin.documents'), icon: '📄', to: '/admin/documents' },
  ]
  return (
    <aside style={{ width: 220, background: 'var(--bg-surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '1.5rem 0.75rem', minHeight: '100vh', flexShrink: 0 }}>
      <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem', paddingInlineStart: '0.5rem' }}>
        <span style={{ fontSize: 20 }}>🔐</span>
        <span className="gradient-text" style={{ fontWeight: 900 }}>CYPHER</span>
      </Link>
      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {items.map(item => (
          <NavLink key={item.to} to={item.to} end={item.to === '/admin'}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <span>{item.icon}</span> {item.label}
          </NavLink>
        ))}
      </nav>
      <button onClick={() => { logout(); navigate('/') }} className="btn-danger" style={{ width: '100%', justifyContent: 'center' }}>Logout</button>
    </aside>
  )
}

// ── Stats Dashboard ──────────────────────────────────────────────────────────
function AdminHomePage() {
  const { t } = useTranslation()
  const [stats, setStats] = useState(null)
  useEffect(() => {
    adminApi.stats().then(({ data }) => setStats(data)).catch(() => {})
  }, [])
  const cards = stats ? [
    { label: t('admin.total_users'),        value: stats.total_users,          icon: '👥', color: '#00f5d4' },
    { label: t('admin.total_programs'),     value: stats.total_programs,       icon: '📁', color: '#a78bfa' },
    { label: t('admin.total_reports'),      value: stats.total_reports,        icon: '📋', color: '#38bdf8' },
    { label: t('admin.open_disputes'),      value: stats.open_disputes,        icon: '⚖️', color: '#fbbf24' },
    { label: t('admin.pending_withdrawals'), value: stats.pending_withdrawals, icon: '💸', color: '#fb923c' },
    { label: 'Organizations',               value: stats.total_organizations,  icon: '🏢', color: '#4ade80' },
  ] : []
  return (
    <div style={{ padding: '2rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.4rem' }}>{t('admin.dashboard')}</h1>
      <p style={{ color: '#64748b', marginBottom: '2rem' }}>Platform overview at a glance</p>
      {stats ? (
        <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
          {cards.map((c) => (
            <div key={c.label} className="stat-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '1.5rem' }}>{c.icon}</span>
                <span style={{ fontSize: '2rem', fontWeight: 900, color: c.color }}>{c.value}</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>{c.label}</div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ color: '#64748b' }}>Loading stats...</div>
      )}
    </div>
  )
}

// ── Users Page ────────────────────────────────────────────────────────────────
function AdminUsersPage() {
  const { t } = useTranslation()
  const [users, setUsers] = useState([])
  useEffect(() => { adminApi.users().then(({ data }) => setUsers(data)).catch(() => {}) }, [])
  return (
    <div style={{ padding: '2rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>{t('admin.users')}</h1>
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <table className="data-table">
          <thead><tr><th>Name</th><th>Email</th><th>Username</th><th>Active</th><th>Verified</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.user_id}>
                <td style={{ fontWeight: 500 }}>{u.full_name}</td>
                <td style={{ color: '#64748b', fontSize: '0.85rem' }}>{u.email}</td>
                <td style={{ fontFamily: 'Fira Code, monospace', fontSize: '0.8rem', color: '#00f5d4' }}>@{u.username}</td>
                <td><span style={{ color: u.is_active ? '#4ade80' : '#f87171' }}>{u.is_active ? '✓' : '✗'}</span></td>
                <td><span style={{ color: u.is_verified ? '#4ade80' : '#f87171' }}>{u.is_verified ? '✓' : '✗'}</span></td>
                <td>
                  {u.is_active && (
                    <button onClick={() => adminApi.deactivateUser(u.user_id).then(() => setUsers(users.map(x => x.user_id === u.user_id ? { ...x, is_active: false } : x)))}
                      style={{ fontSize: '0.75rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 4, padding: '0.2rem 0.6rem', color: '#f87171', cursor: 'pointer' }}>
                      Deactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Audit Logs Page ───────────────────────────────────────────────────────────
function AdminAuditPage() {
  const { t } = useTranslation()
  const [logs, setLogs] = useState([])
  useEffect(() => { adminApi.auditLogs({ limit: 50 }).then(({ data }) => setLogs(data)).catch(() => {}) }, [])
  return (
    <div style={{ padding: '2rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>{t('admin.audit_logs')}</h1>
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <table className="data-table">
          <thead><tr><th>Action</th><th>Entity</th><th>IP</th><th>Timestamp</th></tr></thead>
          <tbody>
            {logs.map(l => (
              <tr key={l.log_id}>
                <td style={{ fontFamily: 'Fira Code, monospace', fontSize: '0.8rem', color: '#00f5d4' }}>{l.action}</td>
                <td style={{ color: '#64748b', fontSize: '0.8rem' }}>{l.target_entity}</td>
                <td style={{ fontFamily: 'Fira Code, monospace', fontSize: '0.75rem', color: '#94a3b8' }}>{l.ip_address}</td>
                <td style={{ color: '#64748b', fontSize: '0.8rem' }}>{new Date(l.timestamp).toLocaleString()}</td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>No audit logs</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Withdrawals Queue ────────────────────────────────────────────────────────
function AdminWithdrawalsPage() {
  const { t } = useTranslation()
  const [wds, setWds] = useState([])
  useEffect(() => { adminApi.pendingWithdrawals().then(({ data }) => setWds(data)).catch(() => {}) }, [])
  const process = async (id, status) => {
    await walletApi.processWithdrawal(id, status)
    setWds(wds.map(w => w.withdrawal_id === id ? { ...w, status } : w))
  }
  return (
    <div style={{ padding: '2rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>{t('admin.withdrawals')}</h1>
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <table className="data-table">
          <thead><tr><th>Amount</th><th>Method</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            {wds.map(w => (
              <tr key={w.withdrawal_id}>
                <td style={{ fontWeight: 700, color: '#fbbf24' }}>${w.amount?.toFixed(2)}</td>
                <td style={{ color: '#64748b', fontSize: '0.85rem' }}>{w.method}</td>
                <td><span className={`badge badge-${w.status}`}>{w.status}</span></td>
                <td style={{ color: '#64748b', fontSize: '0.8rem' }}>{new Date(w.created_at).toLocaleDateString()}</td>
                <td style={{ display: 'flex', gap: '0.4rem' }}>
                  <button onClick={() => process(w.withdrawal_id, 'COMPLETED')} style={{ fontSize: '0.75rem', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 4, padding: '0.2rem 0.5rem', color: '#4ade80', cursor: 'pointer' }}>Complete</button>
                  <button onClick={() => process(w.withdrawal_id, 'FAILED')} style={{ fontSize: '0.75rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 4, padding: '0.2rem 0.5rem', color: '#f87171', cursor: 'pointer' }}>Fail</button>
                </td>
              </tr>
            ))}
            {wds.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>No pending withdrawals</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Disputes Page ────────────────────────────────────────────────────────────
function AdminDisputesPage() {
  const { t } = useTranslation()
  const [disputes, setDisputes] = useState([])
  useEffect(() => { adminApi.disputes().then(({ data }) => setDisputes(data)).catch(() => {}) }, [])
  const resolve = async (id) => {
    const verdict = prompt('Enter verdict:')
    if (verdict) {
      await adminApi.resolveDispute(id, verdict, 'RESOLVED')
      setDisputes(disputes.map(d => d.dispute_id === id ? { ...d, status: 'RESOLVED' } : d))
    }
  }
  return (
    <div style={{ padding: '2rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1.5rem' }}>{t('admin.disputes')}</h1>
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <table className="data-table">
          <thead><tr><th>Reason</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            {disputes.map(d => (
              <tr key={d.dispute_id}>
                <td style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.reason}</td>
                <td><span className={`badge badge-${d.status}`}>{d.status}</span></td>
                <td style={{ color: '#64748b', fontSize: '0.8rem' }}>{new Date(d.created_at).toLocaleDateString()}</td>
                <td>
                  {d.status !== 'RESOLVED' && (
                    <button onClick={() => resolve(d.dispute_id)} style={{ fontSize: '0.75rem', background: 'rgba(0,245,212,0.1)', border: '1px solid rgba(0,245,212,0.3)', borderRadius: 4, padding: '0.2rem 0.5rem', color: '#00f5d4', cursor: 'pointer' }}>Resolve</button>
                  )}
                </td>
              </tr>
            ))}
            {disputes.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>No disputes</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <AdminSidebar />
      <main style={{ flex: 1, background: 'var(--bg-base)', overflowY: 'auto' }}>
        <Outlet />
      </main>
    </div>
  )
}

export { AdminHomePage, AdminUsersPage, AdminAuditPage, AdminWithdrawalsPage, AdminDisputesPage }
