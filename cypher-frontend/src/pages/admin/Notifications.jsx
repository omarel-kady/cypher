import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Bell, Send, Users } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common'
import { toast } from 'react-toastify'

const TARGETS = [
  { value: 'ALL', label: 'All Users' },
  { value: 'RESEARCHER', label: 'Researchers' },
  { value: 'ORG_MEMBER', label: 'Organizations' },
  { value: 'STAFF', label: 'Staff' },
  { value: 'SPECIFIC_USER', label: 'Specific User' },
]

const CHANNELS = [
  { value: 'EMAIL', label: 'Email' },
  { value: 'IN_APP', label: 'In-App' },
]

export default function Notifications() {
  const [target, setTarget] = useState('ALL')
  const [userSearch, setUserSearch] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [channel, setChannel] = useState('EMAIL')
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
      toast.success('Notification queued successfully')
      setConfirmOpen(false)
      setSubject('')
      setMessage('')
    },
    onError: err => {
      setConfirmOpen(false)
      toast.error(err.response?.data?.detail || 'Failed to send notification')
    },
  })

  const canSend = subject.trim() && message.trim() && (target === 'SPECIFIC_USER' ? !!selectedUser : true)

  return (
    <div className="space-y-6">
      <PageHeader title="Notification Center" subtitle="Broadcast messages to platform users" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compose panel */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card space-y-5">
            <h3 className="text-white font-semibold">Compose Notification</h3>

            {/* Target */}
            <div>
              <label className="block text-xs text-gray-400 mb-2">Audience</label>
              <div className="flex gap-3 flex-wrap">
                {TARGETS.map(t => (
                  <label key={t.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="target"
                      value={t.value}
                      checked={target === t.value}
                      onChange={() => setTarget(t.value)}
                      className="accent-indigo-500"
                    />
                    <span className="text-gray-300 text-sm">{t.label}</span>
                  </label>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-400" />
                <span className="text-indigo-400 text-sm font-medium">
                  {target === 'SPECIFIC_USER' ? '1 recipient' : `~${recipientCount} recipients`}
                </span>
              </div>
              {target === 'SPECIFIC_USER' && (
                <div className="mt-4 relative">
                  <label className="block text-xs text-gray-400 mb-1">Search User <span className="text-red-400">*</span></label>
                  {!selectedUser ? (
                    <div className="relative">
                      <input
                        className="input w-full"
                        placeholder="Type name or email to search..."
                        value={userSearch}
                        onChange={e => setUserSearch(e.target.value)}
                      />
                      {userSearch.length >= 2 && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-gray-900 border border-gray-700 rounded-lg shadow-xl overflow-hidden z-10">
                          {usersLoading ? (
                            <div className="p-3 text-center text-gray-400 text-sm">Searching...</div>
                          ) : searchedUsers.length === 0 ? (
                            <div className="p-3 text-center text-gray-400 text-sm">No users found</div>
                          ) : (
                            searchedUsers.map(u => (
                              <button
                                key={u.user_id}
                                className="w-full text-left px-3 py-2 hover:bg-gray-800 border-b border-gray-800 last:border-0 transition-colors"
                                onClick={() => {
                                  setSelectedUser(u)
                                  setUserSearch('')
                                }}
                              >
                                <div className="text-sm text-white font-medium">{u.full_name}</div>
                                <div className="text-xs text-gray-400">{u.email}</div>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                      <div>
                        <div className="text-sm font-medium text-white">{selectedUser.full_name}</div>
                        <div className="text-xs text-gray-400">{selectedUser.email}</div>
                      </div>
                      <button 
                        className="text-xs text-indigo-400 hover:text-indigo-300 font-medium px-2 py-1 bg-white/5 rounded"
                        onClick={() => setSelectedUser(null)}
                      >
                        Change
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Channel */}
            <div>
              <label className="block text-xs text-gray-400 mb-2">Channel</label>
              <div className="flex gap-3">
                {CHANNELS.map(c => (
                  <label key={c.value} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="channel"
                      value={c.value}
                      checked={channel === c.value}
                      onChange={() => setChannel(c.value)}
                      className="accent-indigo-500"
                    />
                    <span className="text-gray-300 text-sm">{c.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Subject</label>
              <input
                className="input w-full"
                placeholder="e.g. Platform Maintenance Scheduled"
                value={subject}
                onChange={e => setSubject(e.target.value)}
              />
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Message</label>
              <textarea
                className="input w-full h-36 resize-none"
                placeholder="Write your message here…"
                value={message}
                onChange={e => setMessage(e.target.value)}
              />
            </div>

            <div className="flex justify-end">
              <button
                className="btn-primary flex items-center gap-2"
                disabled={!canSend}
                onClick={() => setConfirmOpen(true)}
              >
                <Send className="h-4 w-4" /> Send Notification
              </button>
            </div>
          </div>
        </div>

        {/* Recent log */}
        <div className="card space-y-3">
          <h3 className="text-white font-semibold text-sm">Recent Broadcasts</h3>
          {logsLoading ? (
            <LoadingSpinner />
          ) : recentNotifications.length === 0 ? (
            <EmptyState icon={Bell} title="No broadcasts yet" description="" />
          ) : (
            <div className="space-y-3">
              {recentNotifications.map(log => (
                <div key={log.log_id} className="border-b border-white/10 pb-3 last:border-0">
                  <div className="text-xs text-gray-400">{new Date(log.timestamp).toLocaleString()}</div>
                  <div className="text-xs text-white mt-0.5">
                    Target: <span className="text-indigo-400">{log.new_payload?.target}</span>
                  </div>
                  <div className="text-xs text-gray-500 truncate">{log.new_payload?.subject}</div>
                  <div className="text-xs text-gray-600">{log.new_payload?.recipient_count} recipients · {log.new_payload?.channel}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Confirm modal */}
      {confirmOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="card max-w-md w-full mx-4 space-y-4">
            <h3 className="text-white font-semibold text-lg">Confirm Broadcast</h3>
            <p className="text-gray-400 text-sm">
              Send <strong className="text-white">"{subject}"</strong> to{' '}
              <strong className="text-indigo-400">~{recipientCount} {TARGETS.find(t => t.value === target)?.label}</strong>{' '}
              via <strong className="text-white">{channel}</strong>?
            </p>
            <div className="flex justify-end gap-3">
              <button className="btn-secondary" onClick={() => setConfirmOpen(false)}>Cancel</button>
              <button
                className="btn-primary flex items-center gap-2"
                disabled={sendMutation.isPending}
                onClick={() => sendMutation.mutate()}
              >
                {sendMutation.isPending ? 'Sending…' : <><Send className="h-4 w-4" /> Confirm Send</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
