import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Shield, Plus, UserPlus, Trash, ShieldCheck, Loader2 } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common'
import { PremiumCard, PremiumShimmer } from '../../components/PremiumUI'
import { toast } from 'react-toastify'
import { ScrollReveal } from '../../components/animation';

export default function AdminManagement() {
  const [modalOpen, setModalOpen] = useState(false)
  const [formData, setFormData] = useState({ email: '', full_name: '', password: '', staff_type: 'TRIAGE' })
  const qc = useQueryClient()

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
            className="flex items-center justify-center gap-3 px-8 py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 hover:bg-indigo-500 transition-all group w-full sm:w-auto"
          >
            <UserPlus size={18} className="group-hover:scale-110 transition-transform" /> 
            APPEND_STAFF_NODE
          </button>
        }
      />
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
                    <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-black text-sm">
                        {admin.full_name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <div className="text-white font-black text-xs uppercase tracking-tight">{admin.full_name || 'Unknown'}</div>
                      <div className="text-gray-600 font-black text-[9px] uppercase tracking-widest mt-1 italic">{admin.email}</div>
                    </div>
                  </div>
                  <div className="text-[8px] font-black text-indigo-400 bg-indigo-500/10 px-4 py-2 rounded-lg border border-indigo-500/20 text-center uppercase tracking-widest">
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
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-black text-sm">
                        {s.full_name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <div className="text-white font-black text-xs uppercase tracking-tight">{s.full_name || 'Unknown'}</div>
                      <div className="text-gray-600 font-black text-[9px] uppercase tracking-widest mt-1 italic">{s.email}</div>
                    </div>
                  </div>
                  <div className="text-[8px] font-black text-emerald-400 bg-emerald-500/10 px-4 py-2 rounded-lg border border-emerald-500/20 text-center uppercase tracking-widest">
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
            
            <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-2 relative z-10">APPEND_STAFF_NODE</h3>
            <p className="text-[10px] text-gray-500 font-extrabold uppercase tracking-widest mb-10 relative z-10 italic">Initialize a new operative node into the platform matrix.</p>
            
            <form onSubmit={handleCreate} className="space-y-6 relative z-10">
              <div className="space-y-2">
                <label className="block text-[9px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Tactical Name</label>
                <input required className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800" value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="block text-[9px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Comms Email</label>
                <input required type="email" className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="block text-[9px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Access Cipher</label>
                <input required type="password" minLength={8} className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="block text-[9px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Clearance Protocol</label>
                <select className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all appearance-none" value={formData.staff_type} onChange={e => setFormData({ ...formData, staff_type: e.target.value })}>
                  <option value="TRIAGE" className="bg-black">TRIAGE_TEAM (TRIGGER)</option>
                  <option value="SUPPORT" className="bg-black">SUPPORT_TEAM</option>
                </select>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-white/5">
                <button 
                    type="submit" 
                    disabled={createStaffMutation.isPending}
                    className="flex-1 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/20 transition-all flex items-center justify-center gap-3 order-1 sm:order-2"
                >
                  {createStaffMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : 'INITIALIZE_NODE'}
                </button>
                <button 
                    type="button" 
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all text-center order-2 sm:order-1"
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
