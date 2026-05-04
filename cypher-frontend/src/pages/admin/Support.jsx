import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { LifeBuoy, Search, Shield, Mail, RefreshCw, Ban, User, Phone, Lock, CheckCircle, XCircle, Trash2, ShieldAlert } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState, StatusBadge } from '../../components/common'
import { toast } from 'react-toastify'
import { ScrollReveal } from '../../components/animation';

export default function Support() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialSearch = searchParams.get('search') || ''
  const [search, setSearch] = useState(initialSearch)
  const [selectedUser, setSelectedUser] = useState(null)
  const [modal, setModal] = useState(null) // 'reset-pw' | 'verify-email' | 'change-email' | 'ban'
  const [newEmail, setNewEmail] = useState('')
  const [emailReason, setEmailReason] = useState('')
  const qc = useQueryClient()

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-support-users', search],
    queryFn: () => adminApi.getUsers({ search, page_size: 10 }),
    enabled: search.length >= 2,
  })
  const users = usersData?.data?.items ?? []

  // Auto-select first user if searching by exact email (from URL)
  useEffect(() => {
    if (users.length === 1 && search === initialSearch) {
      setSelectedUser(users[0])
    }
  }, [users, search, initialSearch])

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ['admin-user-detail', selectedUser?.user_id],
    queryFn: () => adminApi.getUserDetail(selectedUser.user_id),
    enabled: !!selectedUser,
  })
  const detail = detailData?.data ?? null

  const mutation = (fn, successMsg) => useMutation({
    mutationFn: fn,
    onSuccess: () => {
      toast.success(successMsg)
      setModal(null)
      setNewEmail('')
      setEmailReason('')
      qc.invalidateQueries(['admin-user-detail', selectedUser?.user_id])
      qc.invalidateQueries(['admin-support-users'])
    },
    onError: err => toast.error(err.response?.data?.detail || 'Action failed'),
  })

  // ... (mutations same as before)
  const resetPwMutation = mutation(() => adminApi.sendPasswordReset(selectedUser.user_id), 'Password reset email queued')
  const verifyEmailMutation = mutation(() => adminApi.verifyEmail(selectedUser.user_id), 'Email manually verified')
  const changeEmailMutation = mutation(() => adminApi.changeEmail(selectedUser.user_id, { new_email: newEmail, reason: emailReason }), 'Email updated and verification sent')
  const banMutation = mutation(() => adminApi.setUserStatus(selectedUser.user_id, { is_active: detail?.is_active === false, reason: 'Admin action from Support page' }), detail?.is_active ? 'User banned' : 'User unbanned')
  const disableMfaMutation = mutation(() => adminApi.disableMfa(selectedUser.user_id), 'MFA disabled for user')
  const removeKycMutation = mutation(() => adminApi.removeKyc(selectedUser.user_id), 'User KYC info removed')
  const deleteUserMutation = mutation(() => adminApi.deleteUser(selectedUser.user_id), 'User deleted successfully')

  const abuseMutation = useMutation({
    mutationFn: (delta) => adminApi.adjustAbuseScore(selectedUser.user_id, { delta, reason: 'Admin adjustment via Support' }),
    onSuccess: (_, delta) => {
      toast.success(`Abuse score ${delta > 0 ? 'increased' : 'decreased'}.`)
      qc.invalidateQueries(['admin-user-detail', selectedUser?.user_id])
    },
    onError: err => toast.error(err.response?.data?.detail || 'Adjustment failed')
  })

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      <ScrollReveal once={false} delay={0.05} distance={20}>
      <PageHeader title="User Support" subtitle="Search and assist individual users" />
      </ScrollReveal>

      <ScrollReveal once={false} delay={0.1} distance={20}>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Search panel */}
        <div className="space-y-4 lg:col-span-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <input
              className="input w-full pl-9 bg-[#111214] border-white/10"
              placeholder="Email or username…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  setSearchParams({ search: search })
                }
              }}
            />
          </div>
          <button 
            onClick={() => setSearchParams({ search: search })}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold uppercase tracking-widest rounded-lg transition-all shadow-lg shadow-indigo-600/20"
          >
            EXECUTE_SEARCH
          </button>
          <div className="space-y-2 overflow-y-auto max-h-[600px] pr-1 custom-scrollbar">
            {usersLoading && <div className="flex justify-center py-4"><LoadingSpinner /></div>}
            {!usersLoading && search.length >= 2 && users.length === 0 && (
              <p className="text-gray-400 text-xs text-center py-4 bg-[#111214] rounded-lg border border-dashed border-white/10">No users found</p>
            )}
            {users.map(u => (
              <button
                key={u.user_id}
                onClick={() => setSelectedUser(u)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200 group ${selectedUser?.user_id === u.user_id
                    ? 'border-indigo-500 bg-indigo-500/15 ring-1 ring-indigo-500/50 shadow-lg shadow-indigo-500/20'
                    : 'border-white/10 bg-[#111214] hover:bg-[#1a1b1e] hover:border-white/20'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-white text-sm font-bold truncate group-hover:text-indigo-400 transition-colors">{u.full_name || u.username}</div>
                    <div className="text-gray-400 text-xs font-bold truncate">{u.email}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className="lg:col-span-3">
          {!selectedUser ? (
            <div className="card flex flex-col items-center justify-center py-32 text-center border-dashed border-2 border-white/5 hover:border-white/10 transition-colors bg-[#0a0a0b]">
              <LifeBuoy className="h-20 w-20 text-indigo-500/20 mb-4 animate-pulse" />
              <h3 className="text-white font-bold text-lg">Select a user</h3>
              <p className="text-gray-400 text-sm max-w-[200px] mt-2 font-medium">Search and select a user to manage their account</p>
            </div>
          ) : detailLoading ? (
            <div className="card flex flex-col items-center justify-center py-24 bg-[#111214]"><LoadingSpinner size="lg" /><p className="text-gray-300 text-sm mt-4 font-bold">Fetching profile data...</p></div>
          ) : detail ? (
            <div className="space-y-6 animate-fadeIn">
              {/* Profile Card */}
              <div className="card overflow-hidden bg-[#111214] border-white/10">
                <div className="p-8 bg-gradient-to-r from-indigo-500/20 to-transparent border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-6">
                    <div className="h-20 w-20 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-3xl font-semibold shadow-2xl shadow-indigo-500/40">
                      {detail.full_name?.charAt(0) || detail.username?.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-white font-semibold text-2xl flex items-center gap-3">
                        {detail.full_name}
                        {detail.is_verified && <CheckCircle className="h-5 w-5 text-emerald-400" title="Verified" />}
                      </h3>
                      <p className="text-gray-300 text-base font-bold">{detail.email}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="text-xs bg-zinc-900 text-zinc-400 px-3 py-1 rounded-full font-semibold border border-white/5">@{detail.username}</span>
                        <span className="text-xs bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full font-semibold uppercase tracking-widest">{detail.user_type?.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-3">
                    <StatusBadge status={detail.is_active ? 'ACTIVE' : 'SUSPENDED'} />
                    <p className="text-xs text-gray-500 font-semibold">UID: {detail.user_id}</p>
                  </div>
                </div>

                <div className="p-8">
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                    {[
                      { label: 'Email Status', val: detail.is_verified ? 'Verified' : 'Unverified', ok: detail.is_verified, icon: Mail },
                      { label: 'Phone', val: detail.phone_verified ? (detail.phone_number || 'Linked') : 'Not Linked', ok: detail.phone_verified, icon: Phone },
                      { label: '2FA Security', val: detail.mfa_enabled ? 'Enabled' : 'Disabled', ok: detail.mfa_enabled, icon: Lock },
                      { label: 'KYC Identity', val: detail.kyc_status?.replace(/_/g, ' ') || 'NONE', ok: detail.kyc_status === 'APPROVED', icon: Shield },
                      {
                        label: 'Abuse Score',
                        val: (
                          <div className="flex items-center gap-2">
                            <button onClick={() => abuseMutation.mutate(-5)} disabled={abuseMutation.isPending} className="p-1 hover:bg-emerald-500/20 rounded text-emerald-500 transition-colors">—</button>
                            <span>{detail.abuse_score ?? 0}</span>
                            <button onClick={() => abuseMutation.mutate(5)} disabled={abuseMutation.isPending} className="p-1 hover:bg-red-500/20 rounded text-red-500 transition-colors">+</button>
                          </div>
                        ),
                        ok: (detail.abuse_score || 0) < 40,
                        icon: ShieldAlert,
                        color: (detail.abuse_score || 0) > 40 ? 'text-red-400' : 'text-emerald-400',
                        customVal: true
                      },
                    ].map(({ label, val, ok, icon: Icon, color, customVal }) => (
                      <div key={label} className="bg-zinc-900 rounded-2xl p-5 border border-white/5 flex flex-col items-center text-center group hover:bg-zinc-800 transition-all duration-300">
                        <div className={`p-3 rounded-xl mb-3 ${ok ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                          <Icon className={`h-5 w-5 ${ok ? 'text-emerald-400' : 'text-red-400'}`} />
                        </div>
                        {customVal ? (
                          <div className={`text-sm font-semibold w-full flex justify-center ${color}`}>{val}</div>
                        ) : (
                          <div className={`text-sm font-semibold truncate w-full ${color || (ok ? 'text-white' : 'text-zinc-500')}`}>{val}</div>
                        )}
                        <div className="text-xs text-zinc-500 mt-2 uppercase font-semibold tracking-widest">{label}</div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3 mt-10 pt-8 border-t border-white/5">
                    <button onClick={() => setModal('reset-pw')} className="btn-secondary text-xs font-bold px-4 py-2 flex items-center gap-2 border-white/10 hover:bg-white/5"><RefreshCw className="h-4 w-4" /> Send Password Reset</button>
                    {!detail.is_verified && <button onClick={() => setModal('verify-email')} className="btn-secondary text-xs font-bold px-4 py-2 flex items-center gap-2 hover:bg-emerald-500/10 hover:text-emerald-400 border-white/10 hover:border-emerald-500/30"><Mail className="h-4 w-4" /> Verify Email</button>}
                    <button onClick={() => setModal('change-email')} className="btn-secondary text-xs font-bold px-4 py-2 flex items-center gap-2 border-white/10 hover:bg-white/5"><Mail className="h-4 w-4" /> Change Email</button>
                    <button onClick={() => setModal('ban')} className={`text-xs font-bold px-4 py-2 flex items-center gap-2 btn-secondary ${detail.is_active ? 'text-red-400 hover:bg-red-500/10 border-red-500/30' : 'bg-indigo-600 text-white border-indigo-500'}`}><Ban className="h-4 w-4" /> {detail.is_active ? 'Ban User' : 'Restore'}</button>
                    {detail.mfa_enabled && <button onClick={() => setModal('disable-mfa')} className="btn-secondary text-xs font-bold px-4 py-2 flex items-center gap-2 border-white/10 hover:bg-white/5"><Lock className="h-4 w-4" /> Disable 2FA</button>}
                    <button onClick={() => setModal('delete-user')} className="btn-danger text-xs font-bold px-4 py-2 flex items-center gap-2 bg-red-600/10 text-red-500 border-red-500/30 hover:bg-red-600 group hover:text-white"><Trash2 className="h-4 w-4" /> Delete</button>
                  </div>
                </div>
              </div>

              {/* Activity Card */}
              <div className="card overflow-hidden bg-[#111214] border-white/10">
                <div className="px-8 py-5 bg-white/[0.02] border-b border-white/5 flex items-center justify-between">
                  <h4 className="text-white font-semibold text-sm tracking-widest uppercase flex items-center gap-2">Protocol History</h4>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500 font-bold">REALTIME MONITOR</span>
                    <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                  </div>
                </div>
                <div className="p-4">
                  {detail.recent_activity.length === 0 ? (
                    <div className="py-16 text-center text-zinc-600 text-xs font-bold uppercase tracking-widest italic opacity-50">No operational logs for this cycle</div>
                  ) : (
                    <div className="space-y-1">
                      {detail.recent_activity.map((a, i) => (
                        <div key={i} className="flex items-center gap-6 py-4 px-6 rounded-2xl hover:bg-white/[0.03] transition-colors group">
                          <div className="text-xs text-zinc-500 font-semibold w-40 shrink-0">{new Date(a.timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</div>
                          <div className="shrink-0">
                            <code className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase tracking-widest">{a.action}</code>
                          </div>
                          <div className="flex-1 text-[12px] text-zinc-400 group-hover:text-white transition-colors font-bold">
                            Effected Node: <span className="text-indigo-400">{a.target_entity}</span>
                            {a.metadata && <span className="text-zinc-600 ml-3 italic font-medium opacity-50">— param: {JSON.stringify(a.metadata).slice(0, 60)}...</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      </ScrollReveal>

      {/* Modals - Same logic but with slightly cleaner card styling */}
      {modal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="card max-w-sm w-full space-y-5 p-8 border-indigo-500/30 shadow-2xl shadow-black">
            {modal === 'reset-pw' && (
              <>
                <div className="h-12 w-12 rounded-full bg-indigo-500/10 flex items-center justify-center mx-auto mb-2"><RefreshCw className="h-6 w-6 text-indigo-400" /></div>
                <div className="text-center">
                  <h3 className="text-white font-bold text-lg">Send Password Reset</h3>
                  <p className="text-gray-400 text-sm mt-2 font-medium">An email will be sent to <span className="text-white decoration-indigo-500 underline">{detail?.email}</span> with instructions.</p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button className="btn-secondary py-2.5" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-primary py-2.5 shadow-lg shadow-indigo-500/20" disabled={resetPwMutation.isPending} onClick={() => resetPwMutation.mutate()}>
                    {resetPwMutation.isPending ? 'Sending…' : 'Confirm'}
                  </button>
                </div>
              </>
            )}
            {/* ... (other modals similarly updated for consistency) ... */}
            {modal === 'verify-email' && (
              <>
                <div className="h-12 w-12 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-2"><CheckCircle className="h-6 w-6 text-emerald-400" /></div>
                <div className="text-center">
                  <h3 className="text-white font-bold text-lg">Manual Verification</h3>
                  <p className="text-gray-400 text-sm mt-2 font-medium">Bypass the email verification step for this user?</p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button className="btn-secondary py-2.5" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-primary py-2.5 bg-emerald-600 hover:bg-emerald-500 border-none shadow-lg shadow-emerald-500/20" disabled={verifyEmailMutation.isPending} onClick={() => verifyEmailMutation.mutate()}>
                    {verifyEmailMutation.isPending ? 'Working…' : 'Verify Now'}
                  </button>
                </div>
              </>
            )}
            {modal === 'change-email' && (
              <>
                <h3 className="text-white font-bold text-lg text-center">Change Email</h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-gray-500 uppercase font-bold ml-1">New Address</label>
                    <input className="input w-full mt-1" placeholder="support@target.com" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 uppercase font-bold ml-1">Internal Reason</label>
                    <input className="input w-full mt-1" placeholder="User request / domain change" value={emailReason} onChange={e => setEmailReason(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-primary" disabled={changeEmailMutation.isPending || !newEmail || !emailReason} onClick={() => changeEmailMutation.mutate()}>
                    {changeEmailMutation.isPending ? 'Saving…' : 'Update Email'}
                  </button>
                </div>
              </>
            )}
            {modal === 'ban' && (
              <>
                <div className={`h-12 w-12 rounded-full flex items-center justify-center mx-auto mb-2 ${detail?.is_active ? 'bg-red-500/10' : 'bg-emerald-500/10'}`}>{detail?.is_active ? <Ban className="h-6 w-6 text-red-400" /> : <Shield className="h-6 w-6 text-emerald-400" />}</div>
                <div className="text-center">
                  <h3 className="text-white font-bold text-lg">{detail?.is_active ? 'Ban Account' : 'Restore Account'}</h3>
                  <p className="text-gray-400 text-sm mt-2 font-medium">
                    {detail?.is_active
                      ? `This will lock out ${detail?.full_name} and stop all sessions.`
                      : `This will grant platform access back to ${detail?.full_name}.`}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button className="btn-secondary py-2.5" onClick={() => setModal(null)}>Cancel</button>
                  <button className={`btn py-2.5 font-bold ${detail?.is_active ? 'bg-red-600 hover:bg-red-500 text-white border-none' : 'btn-primary'}`} disabled={banMutation.isPending} onClick={() => banMutation.mutate()}>
                    {banMutation.isPending ? 'Saving…' : (detail?.is_active ? 'Confirm Ban' : 'Confirm Restore')}
                  </button>
                </div>
              </>
            )}
            {modal === 'delete-user' && (
              <>
                <div className="h-12 w-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-2"><ShieldAlert className="h-6 w-6 text-red-500" /></div>
                <div className="text-center">
                  <h3 className="text-white font-bold text-lg">Permanent Action</h3>
                  <p className="text-gray-400 text-sm mt-2">Are you absolutely sure you want to delete <span className="text-white font-bold">{detail?.full_name}</span>? This cannot be undone easily.</p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-4">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg font-bold shadow-lg shadow-red-500/20" disabled={deleteUserMutation.isPending} onClick={() => deleteUserMutation.mutate()}>
                    {deleteUserMutation.isPending ? 'Deleting…' : 'Yes, Delete'}
                  </button>
                </div>
              </>
            )}
            {/* Fallback for other simpler modals */}
            {(modal === 'disable-mfa' || modal === 'remove-kyc') && (
              <>
                <h3 className="text-white font-bold text-lg text-center">{modal === 'disable-mfa' ? 'Disable MFA' : 'Remove KYC'}</h3>
                <p className="text-gray-400 text-sm text-center">Are you sure you want to {modal === 'disable-mfa' ? 'disable 2FA' : 'reset KYC identity'} for this user?</p>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-primary" onClick={() => modal === 'disable-mfa' ? disableMfaMutation.mutate() : removeKycMutation.mutate()}>Confirm</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
