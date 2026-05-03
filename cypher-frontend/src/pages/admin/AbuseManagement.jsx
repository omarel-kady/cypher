import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { adminApi } from '../../api'
import { PageHeader, EmptyState } from '../../components/common'
import { PremiumShimmer } from '../../components/PremiumUI'
import { toast } from 'react-toastify'
import { Shield, ShieldOff, Ban, Clock } from 'lucide-react'
import { fadeUp, staggerContainer, staggerItem } from '../../utils/motionVariants'

export default function AbuseManagement() {
  const [minScore, setMinScore] = useState(0)
  const [page, setPage] = useState(1)
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['abuseScores', page, minScore],
    queryFn: () => adminApi.getAbuseScores({ page, page_size: 20, min_score: minScore }).then(r => r.data),
    staleTime: 30_000,
  })

  const banMutation = useMutation({
    mutationFn: ({ userId, reason }) => adminApi.banUser(userId, { reason }),
    onSuccess: () => { toast.success('User banned'); qc.invalidateQueries(['abuseScores']) },
    onError: err => toast.error(err.response?.data?.detail || 'Failed to ban user'),
  })

  const unbanMutation = useMutation({
    mutationFn: (userId) => adminApi.unbanUser(userId),
    onSuccess: () => { toast.success('User unbanned'); qc.invalidateQueries(['abuseScores']) },
    onError: err => toast.error(err.response?.data?.detail || 'Failed to unban user'),
  })

  const suspendMutation = useMutation({
    mutationFn: ({ userId, duration_hours, reason }) => adminApi.suspendUser(userId, { duration_hours, reason }),
    onSuccess: () => { toast.success('User suspended'); qc.invalidateQueries(['abuseScores']) },
    onError: err => toast.error(err.response?.data?.detail || 'Failed to suspend user'),
  })

  const handleBan = (user) => {
    const reason = window.prompt(`Ban reason for ${user.username}:`)
    if (!reason) return
    banMutation.mutate({ userId: user.user_id, reason })
  }

  const handleSuspend = (user) => {
    const hours = window.prompt(`Suspend ${user.username} for how many hours?`, '24')
    if (!hours || isNaN(Number(hours))) return
    const reason = window.prompt('Reason for suspension:')
    if (!reason) return
    suspendMutation.mutate({ userId: user.user_id, duration_hours: Number(hours), reason })
  }

  const users = data?.users || data?.items || []
  const total = data?.total || 0

  return (
    <div className="pb-20 space-y-8">
      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        <PageHeader
          title="Abuse Management"
          subtitle="Monitor and action high-risk users by abuse score."
        />
      </motion.div>

      {/* Score filter */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible" className="flex items-center gap-4">
        <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Min Abuse Score</label>
        <div className="flex gap-2">
          {[0, 30, 50, 70, 90].map(s => (
            <button
              key={s}
              onClick={() => { setMinScore(s); setPage(1) }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold uppercase tracking-wider transition-all
                ${minScore === s
                  ? 'bg-red-500/20 border-red-500/40 text-red-400'
                  : 'bg-white/[0.03] border-white/5 text-zinc-500 hover:border-white/10'}`}
            >
              {s}+
            </button>
          ))}
        </div>
      </motion.div>

      {/* Users table */}
      <motion.div variants={fadeUp} initial="hidden" animate="visible" className="bg-[#0b0d14] border border-white/10 rounded-[24px] overflow-hidden">
        <div className="hidden md:grid grid-cols-12 px-6 py-3 text-xs font-medium text-zinc-600 uppercase tracking-wider border-b border-white/5">
          <div className="col-span-3">User</div>
          <div className="col-span-3">Email</div>
          <div className="col-span-2 text-center">Abuse Score</div>
          <div className="col-span-2 text-center">Status</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array(8).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-14 rounded-xl" />)}
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center">
            <Shield className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-600 text-sm font-medium uppercase tracking-wider">No users above threshold</p>
          </div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="divide-y divide-white/[0.03]"
          >
            {users.map(user => (
              <motion.div
                key={user.user_id}
                variants={staggerItem}
                className="grid grid-cols-12 items-center px-6 py-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="col-span-3">
                  <div className="text-sm font-semibold text-white">@{user.username}</div>
                  <div className="text-xs text-zinc-600 font-medium">{user.user_type}</div>
                </div>
                <div className="col-span-3 text-xs text-zinc-400 truncate">{user.email}</div>
                <div className="col-span-2 flex justify-center">
                  <span className={`px-3 py-1 rounded-xl text-xs font-semibold border
                    ${user.abuse_score >= 70 ? 'bg-red-500/20 border-red-500/40 text-red-400' :
                      user.abuse_score >= 30 ? 'bg-amber-500/20 border-amber-500/40 text-amber-400' :
                      'bg-zinc-500/20 border-zinc-500/40 text-zinc-400'}`}>
                    {user.abuse_score}
                  </span>
                </div>
                <div className="col-span-2 flex justify-center">
                  <span className={`px-3 py-1 rounded-xl text-xs font-medium border
                    ${user.is_active ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : 'bg-red-500/20 border-red-500/40 text-red-400'}`}>
                    {user.is_active ? 'Active' : 'Banned'}
                  </span>
                </div>
                <div className="col-span-2 flex justify-end gap-2">
                  {user.is_active ? (
                    <>
                      <button
                        onClick={() => handleSuspend(user)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/20 hover:border-yellow-500/40 rounded-xl text-xs font-medium text-yellow-400 transition-all"
                        title="Temporary suspension"
                      >
                        <Clock className="h-3 w-3" /> Suspend
                      </button>
                      <button
                        onClick={() => handleBan(user)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 rounded-xl text-xs font-medium text-red-400 transition-all"
                      >
                        <Ban className="h-3 w-3" /> Ban
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => unbanMutation.mutate(user.user_id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 hover:border-emerald-500/40 rounded-xl text-xs font-medium text-emerald-400 transition-all"
                    >
                      <ShieldOff className="h-3 w-3" /> Unban
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </motion.div>

      {/* Pagination */}
      {total > 20 && (
        <div className="flex justify-center gap-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl text-xs font-medium text-zinc-400 disabled:opacity-30 transition-all">
            Previous
          </button>
          <span className="flex items-center px-4 text-xs font-medium text-zinc-600 uppercase">
            Page {page}
          </span>
          <button onClick={() => setPage(p => p + 1)} disabled={users.length < 20}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl text-xs font-medium text-zinc-400 disabled:opacity-30 transition-all">
            Next
          </button>
        </div>
      )}
    </div>
  )
}
