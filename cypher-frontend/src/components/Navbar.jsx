import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { useState } from 'react'

export default function Navbar() {
  const { t, i18n } = useTranslation()
  const { user, logout, isAdmin, isResearcher, isOrg } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  const toggleLang = () => {
    const newLang = i18n.language === 'ar' ? 'en' : 'ar'
    i18n.changeLanguage(newLang)
    document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.lang = newLang
  }

  const handleLogout = () => { logout(); navigate('/') }

  const dashboardLink = isAdmin() ? '/admin'
    : isOrg() ? '/org'
    : '/researcher'

  return (
    <nav style={{ background: 'rgba(7,9,15,0.95)', borderBottom: '1px solid #1e2d3d', backdropFilter: 'blur(12px)', position: 'sticky', top: 0, zIndex: 100 }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', height: 64 }}>
        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', marginInlineEnd: '2rem' }}>
          <span style={{ fontSize: 24 }}>🔐</span>
          <span style={{ fontWeight: 900, fontSize: '1.2rem', background: 'linear-gradient(135deg, #00f5d4 0%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            CYPHER
          </span>
        </Link>

        {/* Desktop Nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flex: 1 }}>
          <Link to="/programs" style={{ padding: '0.4rem 0.8rem', borderRadius: 6, fontSize: '0.9rem', color: '#94a3b8', textDecoration: 'none' }}
            onMouseEnter={e => e.target.style.color = '#00f5d4'}
            onMouseLeave={e => e.target.style.color = '#94a3b8'}>
            {t('nav.programs')}
          </Link>
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {/* Lang toggle */}
          <button onClick={toggleLang} style={{ background: 'rgba(0,245,212,0.08)', border: '1px solid rgba(0,245,212,0.2)', borderRadius: 6, padding: '0.35rem 0.7rem', color: '#00f5d4', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}>
            {i18n.language === 'ar' ? 'EN' : 'عربي'}
          </button>

          {user ? (
            <>
              <Link to={dashboardLink} className="btn-ghost" style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}>
                {t('nav.dashboard')}
              </Link>
              <button onClick={handleLogout} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 6, padding: '0.4rem 0.9rem', color: '#f87171', fontSize: '0.85rem', cursor: 'pointer' }}>
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost" style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}>
                {t('nav.login')}
              </Link>
              <Link to="/register" className="btn-primary" style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}>
                {t('nav.register')}
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
