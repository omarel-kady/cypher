import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Shield, Plus, UserPlus, Trash, ShieldCheck, Loader2, BrainCircuit, Power, PowerOff, CheckCircle, XCircle } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common'
import { PremiumCard, PremiumShimmer } from '../../components/PremiumUI'
import { toast } from 'react-toastify'
import { ScrollReveal } from '../../components/animation';

export default function AdminManagement() {
  const [modalOpen, setModalOpen] = useState(false)
  const [formData, setFormData] = useState({ email: '', full_name: '', password: '', staff_type: 'TRIAGE' })
  const qc = useQueryClient()

  // NIM AI — global toggle
  const { data: aiStatusData, isLoading: isAiStatusLoading } = useQuery({
    queryKey: ['platform-ai-status'],
    queryFn: () => adminApi.getAiStatus().then(r => r.data),
    staleTime: 30_000,
  })
  const nimEnabled = aiStatusData?.nim_enabled ?? true
  const apiKeyConfigured = aiStatusData?.api_key_configured ?? false

  const aiToggleMutation = useMutation({
    mutationFn: (enabled) => adminApi.setAiStatus({ nim_enabled: enabled }),
    onSuccess: (_, enabled) => {
      toast.success(`NVIDIA NIM AI ${enabled ? 'enabled' : 'disabled'} platform-wide`)
      qc.invalidateQueries(['platform-ai-status'])
    },
    onError: err => toast.error(err.response?.data?.detail || 'Failed to update AI status'),
  })

  // NIM AI — per-feature toggles
  const { data: aiFeaturesData, isLoading: isFeaturesLoading } = useQuery({
    queryKey: ['platform-ai-features'],
    queryFn: () => adminApi.getAiFeatures().then(r => r.data.features),
    staleTime: 30_000,
  })
  const featureToggleMutation = useMutation({
    mutationFn: ({ feature, enabled }) => adminApi.setAiFeature({ feature, enabled }),
    onSuccess: (_, { feature, enabled }) => {
      toast.success(`NIM '${feature}' ${enabled ? 'enabled' : 'disabled'}`)
      qc.invalidateQueries(['platform-ai-features'])
    },
    onError: err => toast.error(err.response?.data?.detail || 'Failed to update feature'),
  })

  // NIM metrics
  const { data: aiMetrics } = useQuery({
    queryKey: ['platform-ai-metrics'],
    queryFn: () => adminApi.getAiMetrics().then(r => r.data),
    staleTime: 60_000,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-staff-list'],
    queryFn: () => adminApi.getStaff(),
  })
  
  const admins = data?.data?.admins ?? []
  const staff = data?.data?.staff ?? []

  const createStaffMutation = useMutation({
    mutationFn: (data) => adminApi.createStaff(data),
    onSuccess: () => {
      toast.success('Staff member created successfully')
      setModalOpen(false)
      setFormData({ email: '', full_name: '', password: '', staff_type: 'TRIAGE' })
      qc.invalidateQueries(['admin-staff-list'])
    },
    onError: err => {
      toast.error(err.response?.data?.detail || 'Failed to create staff member')
    }
  })

  const handleCreate = (e) => {
    e.preventDefault()
    createStaffMutation.mutate(formData)
  }

  return (
    <div className="pb-20 space-y-10">
      <ScrollReveal once={false} delay={0.05} distance={20}>
      <PageHeader 
        title="Personnel Command Center" 
        subtitle="Manage administrative clearance levels and operational staff nodes." 
        actions={
          <button 
            onClick={() => setModalOpen(true)}
            className="flex items-center justify-center gap-3 px-8 py-4 bg-indigo-600 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 hover:bg-indigo-500 transition-all group w-full sm:w-auto"
          >
            <UserPlus size={18} className="group-hover:scale-110 transition-transform" /> 
            APPEND_STAFF_NODE
          </button>
        }
      />
      </ScrollReveal>

      {/* NVIDIA NIM AI Control Panel */}
      <ScrollReveal once={false} delay={0.08} distance={20}>
        <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6 space-y-6">
          {/* Global toggle header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`h-12 w-12 rounded-2xl flex items-center justify-center border ${nimEnabled ? 'bg-violet-500/10 border-violet-500/30' : 'bg-red-500/10 border-red-500/20'}`}>
                <BrainCircuit className={`h-6 w-6 ${nimEnabled ? 'text-violet-400' : 'text-red-400'}`} />
              </div>
              <div>
                <div className="text-sm font-semibold text-white uppercase tracking-tight flex items-center gap-3">
                  NVIDIA NIM AI Engine
                  {isAiStatusLoading ? (
                    <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-white/5 border border-white/5 text-zinc-500 uppercase">Loading...</span>
                  ) : nimEnabled ? (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 uppercase"><CheckCircle className="h-2.5 w-2.5" /> Active</span>
                  ) : (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-red-500/15 border border-red-500/25 text-red-400 uppercase"><XCircle className="h-2.5 w-2.5" /> Disabled</span>
                  )}
                </div>
                <div className="text-xs text-zinc-500 font-bold mt-1">
                  {apiKeyConfigured ? 'API key configured — deepseek-r1 · distill-llama-8b · llama-3.1-405b · phi-3-vision' : 'API key not configured — NIM calls return stubs'}
                </div>
              </div>
            </div>
            <button
              onClick={() => aiToggleMutation.mutate(!nimEnabled)}
              disabled={aiToggleMutation.isPending || isAiStatusLoading}
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-semibold uppercase tracking-widest border transition-all disabled:opacity-50 shrink-0 ${nimEnabled ? 'bg-red-500/10 border-red-500/25 text-red-400 hover:bg-red-500/20' : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/20'}`}
            >
              {aiToggleMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : nimEnabled ? <><PowerOff className="h-3.5 w-3.5" /> Disable All</> : <><Power className="h-3.5 w-3.5" /> Enable All</>}
            </button>
          </div>

          {/* Per-feature toggles */}
          <div className="border-t border-white/5 pt-5">
            <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest mb-4">Per-Feature Controls</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { key: 'triage',      label: 'Triage Analysis',   desc: 'deepseek-r1' },
                { key: 'summary',     label: 'Exec Summary',       desc: 'distill-llama-8b' },
                { key: 'remediation', label: 'Remediation',        desc: 'llama-3.1-405b' },
                { key: 'docs',        label: 'Doc Verification',   desc: 'phi-3-vision' },
              ].map(({ key, label, desc }) => {
                const on = !isFeaturesLoading && (aiFeaturesData?.[key] ?? true)
                const isPending = featureToggleMutation.isPending && featureToggleMutation.variables?.feature === key
                return (
                  <button
                    key={key}
                    onClick={() => featureToggleMutation.mutate({ feature: key, enabled: !on })}
                    disabled={featureToggleMutation.isPending || !nimEnabled}
                    className={`flex flex-col items-start gap-2 p-4 rounded-2xl border text-left transition-all disabled:opacity-40 ${on ? 'bg-violet-500/[0.06] border-violet-500/20 hover:bg-violet-500/10' : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04]'}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className={`text-xs font-semibold uppercase tracking-widest ${on ? 'text-violet-400' : 'text-zinc-600'}`}>{label}</span>
                      {isPending ? <Loader2 className="h-3 w-3 animate-spin text-zinc-500" /> : on ? <CheckCircle className="h-3 w-3 text-emerald-400" /> : <XCircle className="h-3 w-3 text-red-400/50" />}
                    </div>
                    <span className="text-xs font-bold text-zinc-700 font-mono">{desc}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Metrics row */}
          {aiMetrics && (
            <div className="border-t border-white/5 pt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {[
                { label: 'Total Calls',   value: aiMetrics.total_calls ?? 0 },
                { label: 'Cache Hit',     value: `${aiMetrics.cache_hit_rate_pct ?? 0}%` },
                { label: 'Success Rate',  value: `${aiMetrics.success_rate_pct ?? 100}%` },
                { label: 'Avg Latency',   value: `${aiMetrics.avg_latency_ms ?? 0}ms` },
                { label: 'Est. Cost',     value: `$${aiMetrics.estimated_cost_usd ?? 0}` },
                { label: 'DLQ Size',      value: aiMetrics.dlq_size ?? 0, warn: aiMetrics.dlq_size > 0 },
              ].map(({ label, value, warn }) => (
                <div key={label} className="p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                  <div className={`text-sm font-semibold tabular-nums ${warn ? 'text-amber-400' : 'text-white'}`}>{value}</div>
                  <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest mt-0.5">{label}</div>
                </div>
              ))}
            </div>
          )}

          {!nimEnabled && (
            <div className="flex items-start gap-2 px-4 py-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
              <XCircle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-300 font-bold">NIM AI is globally <strong>disabled</strong>. All four features will return stub responses until re-enabled.</p>
            </div>
          )}
        </div>
      </ScrollReveal>

      <ScrollReveal once={false} delay={0.1} distance={20}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Administrators */}
        <PremiumCard title="ADMIN_ORCHESTRATORS" icon={ShieldCheck}>
          {isLoading ? (
            <div className="grid gap-3">
                {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-20 rounded-2xl" />)}
            </div>
          ) : admins.length === 0 ? (
            <EmptyState icon={Shield} title="No root nodes detected" description="System requires at least one orchestrator." />
          ) : (
            <div className="space-y-3">
              {admins.map(admin => (
                <div key={admin.admin_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all group gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-semibold text-sm">
                        {admin.full_name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <div className="text-white font-semibold text-xs uppercase tracking-tight">{admin.full_name || 'Unknown'}</div>
                      <div className="text-gray-600 font-semibold text-xs uppercase tracking-widest mt-1 italic">{admin.email}</div>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-4 py-2 rounded-lg border border-indigo-500/20 text-center uppercase tracking-widest">
                    {admin.admin_level}_ACCESS
                  </div>
                </div>
              ))}
            </div>
          )}
        </PremiumCard>

        {/* Staff / Triage */}
        <PremiumCard title="TACTICAL_OPERATIVES" icon={Shield}>
          {isLoading ? (
            <div className="grid gap-3">
                {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-20 rounded-2xl" />)}
            </div>
          ) : staff.length === 0 ? (
            <EmptyState icon={Shield} title="No operatives active" description="Operational efficiency compromised. Append staff nodes." />
          ) : (
            <div className="space-y-3">
              {staff.map(s => (
                <div key={s.staff_id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all group gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-semibold text-sm">
                        {s.full_name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <div className="text-white font-semibold text-xs uppercase tracking-tight">{s.full_name || 'Unknown'}</div>
                      <div className="text-gray-600 font-semibold text-xs uppercase tracking-widest mt-1 italic">{s.email}</div>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-4 py-2 rounded-lg border border-emerald-500/20 text-center uppercase tracking-widest">
                    {s.staff_type}_PROTOCOL
                  </div>
                </div>
              ))}
            </div>
          )}
        </PremiumCard>
      </div>
      </ScrollReveal>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-[100] p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-[#0f1113] border border-white/10 rounded-[40px] p-8 sm:p-12 max-w-lg w-full shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[80px] pointer-events-none" />
            
            <h3 className="text-2xl font-semibold text-white tracking-tighter uppercase mb-2 relative z-10">APPEND_STAFF_NODE</h3>
            <p className="text-xs text-gray-500 font-extrabold uppercase tracking-widest mb-10 relative z-10 italic">Initialize a new operative node into the platform matrix.</p>
            
            <form onSubmit={handleCreate} className="space-y-6 relative z-10">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-indigo-400/60 uppercase tracking-widest px-1">Tactical Name</label>
                <input required className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800" value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-indigo-400/60 uppercase tracking-widest px-1">Comms Email</label>
                <input required type="email" className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-indigo-400/60 uppercase tracking-widest px-1">Access Cipher</label>
                <input required type="password" minLength={8} className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-indigo-400/60 uppercase tracking-widest px-1">Clearance Protocol</label>
                <select className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all appearance-none" value={formData.staff_type} onChange={e => setFormData({ ...formData, staff_type: e.target.value })}>
                  <option value="TRIAGE" className="bg-black">TRIAGE_TEAM (TRIGGER)</option>
                  <option value="SUPPORT" className="bg-black">SUPPORT_TEAM</option>
                </select>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-white/5">
                <button 
                    type="submit" 
                    disabled={createStaffMutation.isPending}
                    className="flex-1 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/20 transition-all flex items-center justify-center gap-3 order-1 sm:order-2"
                >
                  {createStaffMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : 'INITIALIZE_NODE'}
                </button>
                <button 
                    type="button" 
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl text-xs font-semibold uppercase tracking-widest border border-white/5 transition-all text-center order-2 sm:order-1"
                >
                    ABORT
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}
