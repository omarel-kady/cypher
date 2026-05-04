import { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Bell, Send, Users, ShieldAlert, Monitor, Mail, Search, Activity, CheckCircle2, History } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, EmptyState } from '../../components/common'
import { PremiumCard, PremiumShimmer } from '../../components/PremiumUI'
import { toast } from 'react-toastify'
import { motion, AnimatePresence } from 'framer-motion'
import { ScrollReveal } from '../../components/animation';

const TARGETS = [
  { value: 'ALL', label: 'All Agents', icon: Users, desc: 'Global Broadcast' },
  { value: 'RESEARCHER', label: 'Researchers', icon: Activity, desc: 'Security Experts' },
  { value: 'ORG_MEMBER', label: 'Organizations', icon: ShieldAlert, desc: 'Partners & Owners' },
  { value: 'STAFF', label: 'Staff', icon: Monitor, desc: 'Protocol Ops' },
  { value: 'SPECIFIC_USER', label: 'Direct Entry', icon: Mail, desc: 'Point-to-Point' },
]

const CHANNELS = [
  { value: 'EMAIL', label: 'Secure Email', icon: Mail },
  { value: 'IN_APP', label: 'Protocol Signal', icon: Bell },
]

export default function Notifications() {
  const [searchParams] = useSearchParams()
  const [target, setTarget] = useState(searchParams.get('email') ? 'SPECIFIC_USER' : 'ALL')
  const [userSearch, setUserSearch] = useState('')
  const [selectedUser, setSelectedUser] = useState(
    searchParams.get('email') ? { email: searchParams.get('email'), full_name: searchParams.get('name') || 'IDENTIFIED_NODE' } : null
  )
  const [channel, setChannel] = useState('IN_APP')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const { data: statsData } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => adminApi.getStats(),
  })
  const stats = statsData?.data ?? {}

  const recipientCount = target === 'ALL' ? stats.total_users
    : target === 'RESEARCHER' ? (stats.researchers ?? '—')
    : target === 'ORG_MEMBER' ? (stats.org_members ?? '—')
    : (stats.staff_count ?? '—')

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-notify-users', userSearch],
    queryFn: () => adminApi.getUsers({ search: userSearch, page_size: 5 }),
    enabled: userSearch.length >= 2 && target === 'SPECIFIC_USER',
  })
  const searchedUsers = usersData?.data?.items ?? []

  const { data: logsData, isLoading: logsLoading } = useQuery({
    queryKey: ['admin-notification-logs'],
    queryFn: () => adminApi.getAuditLogs({ search: 'ADMIN_NOTIFICATION', page_size: 20 }),
  })
  const recentNotifications = logsData?.data?.items ?? []

  const sendMutation = useMutation({
    mutationFn: () => adminApi.sendNotification({ target, user_email: selectedUser?.email, subject, message, channel }),
    onSuccess: () => {
      toast.success('Signal Queued Successfully')
      setConfirmOpen(false)
      setSubject('')
      setMessage('')
    },
    onError: err => {
      setConfirmOpen(false)
      toast.error(err.response?.data?.detail || 'Handshake Failed')
    },
  })

  const canSend = subject.trim() && message.trim() && (target === 'SPECIFIC_USER' ? !!selectedUser : true)

  return (
    <div className="pb-20 space-y-10 leading-none">
      <ScrollReveal once={false} delay={0.05} distance={20}>
      <PageHeader title="Protocol Broadcast Hub" subtitle="Initiate global transmissions across the administrative network." />
      </ScrollReveal>

      <ScrollReveal once={false} delay={0.1} distance={20}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-10">
          <PremiumCard title="Signal Composition" icon={Send}>
            <div className="space-y-10">
              {/* Audience Grid */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-6 border-l-2 border-indigo-500 pl-4">Audience Classification</label>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {TARGETS.map(t => (
                    <button
                      key={t.value}
                      onClick={() => setTarget(t.value)}
                      className={`p-4 rounded-2xl border transition-all text-left flex flex-col gap-3 group ${
                        target === t.value 
                        ? 'bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-600/20' 
                        : 'bg-black/40 border-white/5 hover:border-white/10'
                      }`}
                    >
                      <t.icon size={18} className={target === t.value ? 'text-white' : 'text-gray-400 group-hover:text-indigo-400 transition-colors'} />
                      <div>
                        <div className={`text-xs font-semibold uppercase tracking-tight ${target === t.value ? 'text-white' : 'text-gray-200'}`}>{t.label}</div>
                        <div className={`text-xs font-bold mt-1 ${target === t.value ? 'text-indigo-200' : 'text-gray-500'}`}>{t.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-8 flex items-center gap-3 p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl">
                    <History size={16} className="text-indigo-400" />
                    <span className="text-xs font-semibold text-indigo-300 uppercase tracking-tighter">
                        {target === 'SPECIFIC_USER' ? 'Point-to-Point Protocol Engaged' : `APPROXIMATELY ${recipientCount} NODES TARGETED`}
                    </span>
                </div>
              </div>

              {/* Specific User Search */}
              {target === 'SPECIFIC_USER' && (
                <div className="animate-fadeIn">
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-widest mb-4">Identify Destination Agent</label>
                  {!selectedUser ? (
                    <div className="relative flex items-center bg-black/40 border border-white/5 rounded-2xl p-4 focus-within:border-indigo-500/50 transition-colors">
                      <Search size={16} className="text-gray-600 mr-4" />
                      <input
                        className="bg-transparent border-none outline-none text-xs text-white placeholder-gray-700 w-full font-bold uppercase tracking-tight"
                        placeholder="ENTER AGENT HASH OR IDENTIFIER (MIN 2 CHARS)..."
                        value={userSearch}
                        onChange={e => setUserSearch(e.target.value)}
                      />
                      {userSearch.length >= 2 && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-[#0d0e10] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-20">
                          {usersLoading ? (
                             <div className="p-4"><PremiumShimmer className="h-4 rounded" /></div>
                          ) : searchedUsers.length === 0 ? (
                            <div className="p-4 text-center text-xs text-gray-600 font-semibold uppercase tracking-widest">No Matches Found</div>
                          ) : (
                            searchedUsers.map(u => (
                              <button
                                key={u.user_id}
                                className="w-full text-left p-4 hover:bg-white/5 border-b border-white/5 last:border-0 transition-colors flex items-center gap-4"
                                onClick={() => { setSelectedUser(u); setUserSearch(''); }}
                              >
                                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-semibold text-xs">{u.full_name[0]}</div>
                                <div>
                                  <div className="text-xs text-white font-semibold tracking-tight">{u.full_name}</div>
                                  <div className="text-xs text-gray-600 font-bold uppercase">{u.email}</div>
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-4 bg-indigo-600/10 border border-indigo-500/30 rounded-2xl">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-semibold text-xs">{selectedUser.full_name[0]}</div>
                            <div>
                                <div className="text-xs text-white font-semibold tracking-tight uppercase">{selectedUser.full_name}</div>
                                <div className="text-xs text-gray-500 font-bold">{selectedUser.email}</div>
                            </div>
                        </div>
                        <button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-semibold text-indigo-400 uppercase tracking-widest" onClick={() => setSelectedUser(null)}>Reset</button>
                    </div>
                  )}
                </div>
              )}

              {/* Channel & Input */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                   <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4 border-l-2 border-indigo-500 pl-4">Signal Channel</label>
                   <div className="flex gap-4">
                     {CHANNELS.map(c => (
                       <button
                         key={c.value}
                         onClick={() => setChannel(c.value)}
                         className={`flex-1 p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                           channel === c.value ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-black/40 border-white/5 text-gray-400 hover:border-white/10 hover:text-white'
                         }`}
                       >
                         <c.icon size={16} />
                         <span className="text-xs font-semibold uppercase tracking-tight">{c.label}</span>
                       </button>
                     ))}
                   </div>
                </div>
                <div>
                   <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4 border-l-2 border-indigo-500 pl-4">Signal Subject</label>
                   <input
                    className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-bold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-600"
                    placeholder="ENTER PROTOCOL SUBJECT..."
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4 border-l-2 border-indigo-500 pl-4">Signal Content</label>
                <textarea
                  className="w-full bg-black/40 border border-white/5 rounded-2xl p-6 text-xs text-white font-bold outline-none focus:border-indigo-500/50 transition-colors h-48 resize-none leading-relaxed placeholder-gray-600"
                  placeholder="COMPOSE BROADCAST MESSAGE..."
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                />
              </div>

              <div className="flex justify-end border-t border-white/5 pt-10">
                <button
                  className="px-10 py-4 bg-indigo-600 text-white rounded-[24px] font-semibold text-xs uppercase tracking-widest shadow-xl shadow-indigo-600/30 hover:bg-indigo-500 transition-all disabled:opacity-20 flex items-center gap-3 group"
                  disabled={!canSend}
                  onClick={() => setConfirmOpen(true)}
                >
                  <Send size={16} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" /> 
                  Initiate Broadcast
                </button>
              </div>
            </div>
          </PremiumCard>
        </div>

        <div className="space-y-10">
          <PremiumCard title="Broadcast Logs" icon={History}>
            {logsLoading ? (
               <div className="space-y-4">
                 {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-20 rounded-2xl" />)}
               </div>
            ) : recentNotifications.length === 0 ? (
              <EmptyState icon={Bell} title="No logs found" description="The transmission log is currently empty." />
            ) : (
              <div className="space-y-4 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
                {recentNotifications.map(log => (
                  <div key={log.log_id} className="p-5 bg-black/40 border border-white/5 rounded-2xl hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all group">
                    <div className="flex justify-between items-start mb-3">
                       <div className="text-xs font-semibold text-indigo-300 uppercase tracking-widest bg-indigo-500/10 px-2 py-1 rounded border border-indigo-500/20">{log.new_payload?.target}</div>
                       <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest leading-none">{new Date(log.timestamp).toLocaleDateString()}</div>
                    </div>
                    <div className="text-xs font-semibold text-gray-100 tracking-tight mb-2 truncate group-hover:text-indigo-400 transition-colors uppercase">{log.new_payload?.subject}</div>
                    <div className="text-xs text-gray-400 font-semibold uppercase tracking-widest flex items-center gap-2">
                        <span className="w-1 h-1 rounded-full bg-indigo-500" />
                        {log.new_payload?.recipient_count} NODES · {log.new_payload?.channel}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PremiumCard>
        </div>
      </div>
      </ScrollReveal>

      <AnimatePresence>
        {confirmOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-6 leading-none">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-[#0f1012] border border-white/10 p-12 rounded-[48px] max-w-lg w-full shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/5 blur-[100px] pointer-events-none" />
              <h3 className="text-white font-semibold text-3xl mb-4 tracking-tighter uppercase">Confirm Broadcast</h3>
              <p className="text-gray-400 text-sm leading-relaxed mb-10 font-bold">
                You are about to synchronize <span className="text-white font-semibold">"{subject}"</span> to <span className="text-indigo-400 font-semibold">~{recipientCount} nodes</span> across the <span className="text-white">{channel}</span> channel. This operation cannot be reversed.
              </p>
              <div className="flex gap-4">
                <button className="flex-1 py-4 bg-white/5 hover:bg-white/10 rounded-2xl text-xs font-semibold text-gray-400 uppercase tracking-widest transition-all" onClick={() => setConfirmOpen(false)}>Abort Command</button>
                <button
                  className="flex-1 py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-lg shadow-red-600/20 transition-all flex items-center justify-center gap-2"
                  disabled={sendMutation.isPending}
                  onClick={() => sendMutation.mutate()}
                >
                  {sendMutation.isPending ? 'TRANSMITTING...' : <><CheckCircle2 size={16} /> CONFIRM SIGNAL</>}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
