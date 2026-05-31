import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { apiBaseUrl } from '../../api'
import { PremiumShimmer } from '../../components/PremiumUI'
import { TrendingUp, Shield, Users, Bug, AlertCircle } from 'lucide-react'
import { fadeUp, staggerContainer, staggerItem, viewportOnce } from '../../utils/motionVariants'
import useSEO from '../../utils/useSEO'

const MotionDiv = motion.div

const SEVERITY_COLORS = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#3b82f6',
  LOW: '#22c55e',
  NONE: '#6b7280',
  UNKNOWN: '#6b7280',
}

function MiniBar({ label, count, maxCount, color = '#5e6ad2' }) {
  const pct = maxCount > 0 ? Math.min(100, (count / maxCount) * 100) : 0
  return (
    <div className="flex items-center gap-3">
      <div className="w-36 text-xs font-medium text-zinc-400 truncate flex-shrink-0">{label}</div>
      <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
        <MotionDiv
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <div className="w-8 text-right text-xs font-medium text-zinc-500 tabular-nums flex-shrink-0">{count}</div>
    </div>
  )
}

export default function ThreatIntelligence() {
  useSEO({
    title: 'Real Time Threat Intelligence Platform & Feed | Cypher',
    description: 'Access real-time threat intelligence and vulnerability analysis using AI. Stay updated with security risk prioritization and vulnerability intelligence dashboard.',
    keywords: 'real time threat intelligence platform, vulnerability analysis using AI, AI threat intelligence platform, security vulnerability scanner, security exposure management platform, Cypher'
  })

  const { data, isLoading, isError } = useQuery({
    queryKey: ['threatIntelligence'],
    queryFn: () =>
      fetch(`${apiBaseUrl}/intelligence/trends`)
        .then((r) => {
          if (!r.ok) throw new Error('Failed to fetch intelligence')
          return r.json()
        }),
    staleTime: 60_000 * 60,
  })

  const bugTypes = data?.top_bug_types || []
  const severities = data?.severity_distribution || {}
  const stats = data?.stats_this_month || {}
  const maxBugCount = Math.max(...bugTypes.map((b) => b.count), 1)
  const maxSevCount = Math.max(...Object.values(severities), 1)

  return (
    <div className="min-h-screen bg-[#08090a] py-16 px-4">
      <div className="max-w-5xl mx-auto space-y-10">
        {/* Header */}
        <MotionDiv variants={fadeUp} initial="hidden" animate="visible" className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-xs font-medium uppercase tracking-wider mb-6">
            <TrendingUp className="h-3 w-3" />
            Live Intelligence Feed
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">
            Threat{' '}
            <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Intelligence
            </span>
          </h1>
          <p className="text-zinc-400 text-base max-w-2xl mx-auto">
            Anonymized vulnerability trends across the Cypher platform — updated hourly to help security researchers and organizations understand the current threat landscape.
          </p>
        </MotionDiv>

        {/* Stats row */}
        <MotionDiv
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {[
            { label: 'Bugs Found (30d)', value: stats.total_bugs_found, icon: Bug, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
            { label: 'Active Researchers', value: stats.active_researchers, icon: Users, color: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/20' },
            { label: 'Resolved Reports', value: stats.resolved_reports, icon: Shield, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          ].map((s) => (
            <MotionDiv
              key={s.label}
              variants={staggerItem}
              className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">{s.label}</span>
                <div className={`p-2 rounded-xl border ${s.bg}`}>
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                </div>
              </div>
              {isLoading ? (
                <PremiumShimmer className="h-10 rounded-lg" />
              ) : (
                <div className={`text-3xl font-bold ${s.color}`}>
                  {s.value ?? '—'}
                </div>
              )}
            </MotionDiv>
          ))}
        </MotionDiv>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Top Bug Types */}
          <MotionDiv
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
            className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6"
          >
            <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-6">
              Top Vulnerability Types (30d)
            </h2>
            {isLoading ? (
              <div className="space-y-3">
                {Array(7).fill(0).map((_, i) => (
                  <PremiumShimmer key={i} className="h-5 rounded-lg" />
                ))}
              </div>
            ) : isError ? (
              <div className="flex items-center gap-2 text-zinc-600 text-sm">
                <AlertCircle className="h-4 w-4" />
                Failed to load data
              </div>
            ) : bugTypes.length === 0 ? (
              <p className="text-zinc-600 text-sm">No data yet — check back soon.</p>
            ) : (
              <div className="space-y-3">
                {bugTypes.slice(0, 8).map((bt) => (
                  <MiniBar
                    key={bt.type}
                    label={bt.type}
                    count={bt.count}
                    maxCount={maxBugCount}
                    color="#5e6ad2"
                  />
                ))}
              </div>
            )}
          </MotionDiv>

          {/* Severity Distribution */}
          <MotionDiv
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
            className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6"
          >
            <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-6">
              Severity Distribution (6 months)
            </h2>
            {isLoading ? (
              <div className="space-y-3">
                {Array(5).fill(0).map((_, i) => (
                  <PremiumShimmer key={i} className="h-5 rounded-lg" />
                ))}
              </div>
            ) : isError ? (
              <div className="flex items-center gap-2 text-zinc-600 text-sm">
                <AlertCircle className="h-4 w-4" />
                Failed to load data
              </div>
            ) : Object.keys(severities).length === 0 ? (
              <p className="text-zinc-600 text-sm">No data yet — check back soon.</p>
            ) : (
              <div className="space-y-3">
                {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE'].map((sev) =>
                  severities[sev] !== undefined ? (
                    <MiniBar
                      key={sev}
                      label={sev}
                      count={severities[sev]}
                      maxCount={maxSevCount}
                      color={SEVERITY_COLORS[sev] || '#6b7280'}
                    />
                  ) : null
                )}
                {Object.entries(severities)
                  .filter(([k]) => !['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE'].includes(k))
                  .map(([sev, cnt]) => (
                    <MiniBar
                      key={sev}
                      label={sev}
                      count={cnt}
                      maxCount={maxSevCount}
                      color={SEVERITY_COLORS[sev] || '#6b7280'}
                    />
                  ))}
              </div>
            )}
          </MotionDiv>
        </div>

        {/* Footer timestamp */}
        {data?.generated_at && (
          <p className="text-center text-xs font-medium text-zinc-700 uppercase tracking-wider">
            Data refreshed: {new Date(data.generated_at).toLocaleString()}
          </p>
        )}
      </div>
    </div>
  )
}
