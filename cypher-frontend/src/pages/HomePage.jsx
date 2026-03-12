import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'

function MatrixRain() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight
    const cols = Math.floor(canvas.width / 20)
    const drops = Array(cols).fill(1)

    const interval = setInterval(() => {
      ctx.fillStyle = 'rgba(7, 9, 15, 0.05)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = 'rgba(0, 245, 212, 0.35)'
      ctx.font = '14px "Fira Code", monospace'
      for (let i = 0; i < drops.length; i++) {
        const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ'
        const char = chars[Math.floor(Math.random() * chars.length)]
        ctx.fillText(char, i * 20, drops[i] * 20)
        if (drops[i] * 20 > canvas.height && Math.random() > 0.975) drops[i] = 0
        drops[i]++
      }
    }, 40)
    return () => clearInterval(interval)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.4 }}
    />
  )
}

const STATS = [
  { value: '2,400+', labelKey: 'stat_researchers' },
  { value: '180+',   labelKey: 'stat_programs' },
  { value: '$4.2M',  labelKey: 'stat_paid' },
  { value: '12,800+',labelKey: 'stat_vulns' },
]

const STEPS = [
  { icon: '🏢', titleKey: 'step1_title', descKey: 'step1_desc', color: '#00f5d4' },
  { icon: '🔍', titleKey: 'step2_title', descKey: 'step2_desc', color: '#a78bfa' },
  { icon: '🤖', titleKey: 'step3_title', descKey: 'step3_desc', color: '#38bdf8' },
  { icon: '💰', titleKey: 'step4_title', descKey: 'step4_desc', color: '#4ade80' },
]

export default function HomePage() {
  const { t } = useTranslation()

  return (
    <div>
      {/* Hero */}
      <section style={{ position: 'relative', minHeight: '88vh', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <MatrixRain />
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 780, padding: '2rem 1.5rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0,245,212,0.08)', border: '1px solid rgba(0,245,212,0.2)', borderRadius: 9999, padding: '0.4rem 1.2rem', marginBottom: '2rem', fontSize: '0.85rem', color: '#00f5d4' }}>
            <span>⚡</span> AI-Powered Vulnerability Platform
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', fontWeight: 900, lineHeight: 1.1, marginBottom: '1.5rem' }}>
            <span className="gradient-text">{t('home.hero_title')}</span>
          </h1>
          <p style={{ fontSize: 'clamp(1rem, 2vw, 1.25rem)', color: '#94a3b8', marginBottom: '2.5rem', lineHeight: 1.7 }}>
            {t('home.hero_subtitle')}
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register" className="btn-primary" style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}>
              {t('home.cta_researchers')} →
            </Link>
            <Link to="/register" className="btn-ghost" style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}>
              {t('home.cta_organizations')}
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section style={{ background: 'rgba(13,17,23,0.8)', borderTop: '1px solid #1e2d3d', borderBottom: '1px solid #1e2d3d', padding: '3rem 1.5rem' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.5rem', textAlign: 'center' }}>
          {STATS.map((s) => (
            <div key={s.labelKey} className="stat-card animate-fadeUp">
              <div style={{ fontSize: '2.5rem', fontWeight: 900, marginBottom: '0.4rem' }} className="gradient-text">{s.value}</div>
              <div style={{ color: '#64748b', fontSize: '0.875rem' }}>{t(`home.${s.labelKey}`)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '5rem 1.5rem' }}>
        <h2 style={{ textAlign: 'center', fontSize: '2rem', fontWeight: 800, marginBottom: '0.75rem' }}>{t('home.section_how')}</h2>
        <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '3.5rem' }}>Four simple steps to a more secure future</p>
        <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
          {STEPS.map((step, i) => (
            <div key={i} className="glass-card" style={{ padding: '2rem 1.5rem', textAlign: 'center' }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: `${step.color}18`, border: `2px solid ${step.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', fontSize: '1.75rem' }}>
                {step.icon}
              </div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: step.color, letterSpacing: '0.1em', marginBottom: '0.5rem' }}>
                STEP {String(i + 1).padStart(2, '0')}
              </div>
              <h3 style={{ fontWeight: 700, marginBottom: '0.6rem' }}>{t(`home.${step.titleKey}`)}</h3>
              <p style={{ color: '#64748b', fontSize: '0.875rem', lineHeight: 1.7 }}>{t(`home.${step.descKey}`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section style={{ background: 'linear-gradient(135deg, rgba(0,245,212,0.05) 0%, rgba(124,58,237,0.1) 100%)', borderTop: '1px solid rgba(0,245,212,0.1)', borderBottom: '1px solid rgba(0,245,212,0.1)', padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.875rem', fontWeight: 800, marginBottom: '1rem' }}>Ready to get started?</h2>
        <p style={{ color: '#64748b', marginBottom: '2rem' }}>Join thousands of security professionals on Cypher.</p>
        <Link to="/programs" className="btn-primary" style={{ padding: '0.9rem 2.5rem', fontSize: '1.05rem' }}>
          Explore Programs →
        </Link>
      </section>
    </div>
  )
}
