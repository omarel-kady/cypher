import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { PremiumShimmer } from '../../components/PremiumUI'
import { TrendingUp, Shield, Users, Bug, AlertCircle } from 'lucide-react'

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
}
const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
}
const staggerItem = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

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
      <div className="w-36 text-[10px] font-black text-zinc-400 truncate flex-shrink-0">{label}</div>
      <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <div className="w-8 text-right text-[10px] font-black text-zinc-500 tabular-nums flex-shrink-0">{count}</div>
    </div>
  )
}

export default function ThreatIntelligence() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['threatIntelligence'],
    queryFn: () =>
      fetch((import.meta.env.VITE_API_URL || 'http://localhost:8000') + '/intelligence/trends')
        .then((r) => {
          if (!r.ok) throw new Error('Failed to fetch intelligence')
          return r.json()
        }),
    staleTime: 60_000 * 60, // 1 hour cache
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
        <motion.div variants={fadeUp} initial="hidden" animate="visible" className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-[10px] font-black uppercase tracking-widest mb-6">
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
        </motion.div>

        {/* Stats row */}
        <motion.div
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
            <motion.div
              key={s.label}
              variants={staggerItem}
              className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{s.label}</span>
                <div className={`p-2 rounded-xl border ${s.bg}`}>
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                </div>
              </div>
              {isLoading ? (
                <PremiumShimmer className="h-10 rounded-lg" />
              ) : (
                <div className={`text-3xl font-black ${s.color}`}>
                  {s.value ?? '—'}
                </div>
              )}
            </motion.div>
          ))}
        </motion.div>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Top Bug Types */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6"
          >
            <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-6">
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
          </motion.div>

          {/* Severity Distribution */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6"
          >
            <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-6">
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
                {/* Any unlisted keys */}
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
          </motion.div>
        </div>

        {/* Footer timestamp */}
        {data?.generated_at && (
          <p className="text-center text-[9px] font-black text-zinc-700 uppercase tracking-widest">
            Data refreshed: {new Date(data.generated_at).toLocaleString()}
          </p>
        )}
      </div>
    </div>
  )
}
