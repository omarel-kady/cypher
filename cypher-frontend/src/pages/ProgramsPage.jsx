import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { programsApi } from '../services/api'
import SeverityBadge from '../components/SeverityBadge'

function ProgramCard({ program }) {
  return (
    <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '0.25rem' }}>{program.title}</h3>
          <p style={{ color: '#64748b', fontSize: '0.8rem' }}>{program.description}</p>
        </div>
        <span className={`badge badge-${program.status}`}>{program.status}</span>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.75rem', color: '#64748b', background: 'rgba(30,45,61,0.6)', padding: '0.2rem 0.6rem', borderRadius: 4 }}>
          {program.visibility}
        </span>
        {program.start_date && (
          <span style={{ fontSize: '0.75rem', color: '#64748b', background: 'rgba(30,45,61,0.6)', padding: '0.2rem 0.6rem', borderRadius: 4 }}>
            📅 {new Date(program.start_date).toLocaleDateString()}
          </span>
        )}
      </div>
      <Link to={`/programs/${program.program_id}`} className="btn-ghost" style={{ textDecoration: 'none', fontSize: '0.85rem', textAlign: 'center' }}>
        View Details →
      </Link>
    </div>
  )
}

export default function ProgramsPage() {
  const { t } = useTranslation()
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    programsApi.list({ visibility: 'PUBLIC', limit: 50 })
      .then(({ data }) => setPrograms(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = programs.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '3rem 1.5rem' }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
          {t('programs.title')}
        </h1>
        <p style={{ color: '#64748b' }}>{t('programs.subtitle')}</p>
      </div>

      {/* Search */}
      <div style={{ marginBottom: '2rem' }}>
        <input
          className="form-input"
          style={{ maxWidth: 400 }}
          placeholder={t('programs.search')}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', color: '#64748b', padding: '4rem' }}>Loading programs...</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', color: '#64748b', padding: '4rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
          No programs found
        </div>
      ) : (
        <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
          {filtered.map(p => <ProgramCard key={p.program_id} program={p} />)}
        </div>
      )}
    </div>
  )
}
