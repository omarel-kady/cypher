import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import {
  LifeBuoy, Search, Shield, Mail, RefreshCw, Ban, Phone, Lock,
  CheckCircle, Trash2, ShieldAlert, ChevronDown, Activity, AlertTriangle,
} from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, StatusBadge } from '../../components/common'
import { toast } from 'react-toastify'

const USER_TYPES = ['All', 'RESEARCHER', 'ORG_MEMBER', 'STAFF', 'ADMIN']
const STATUSES   = ['All', 'active', 'banned']

const selectStyle = { textTransform: 'none', letterSpacing: 'normal', fontWeight: '400', fontSize: '13px' }

function riskLevel(score) {
  if (score >= 75) return { label: 'CRITICAL', color: 'text-red-400',    bar: 'bg-red-500',    bg: 'bg-red-500/10',    border: 'border-red-500/20'    }
  if (score >= 50) return { label: 'HIGH',     color: 'text-orange-400', bar: 'bg-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500/20' }
  if (score >= 25) return { label: 'MEDIUM',   color: 'text-yellow-400', bar: 'bg-yellow-500', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' }
  return            { label: 'LOW',      color: 'text-emerald-400', bar: 'bg-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' }
}

function actionColor(action = '') {
  const a = action.toLowerCase()
  if (a.includes('delete') || a.includes('ban') || a.includes('remove')) return 'bg-red-500/10 text-red-400 border-red-500/20'
  if (a.includes('login') || a.includes('auth') || a.includes('mfa'))    return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
  if (a.includes('update') || a.includes('change') || a.includes('edit')) return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
  if (a.includes('create') || a.includes('register') || a.includes('add')) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  return 'bg-white/5 text-gray-400 border-white/10'
}

export default function Support() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialSearch = searchParams.get('search') || ''
  const [search,       setSearch]       = useState(initialSearch)
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)
  const [typeFilter,   setTypeFilter]   = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedUser, setSelectedUser] = useState(null)
  const [modal,        setModal]        = useState(null)
  const [newEmail,     setNewEmail]     = useState('')
  const [emailReason,  setEmailReason]  = useState('')
  const qc = useQueryClient()

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 250)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const next = {}
    if (debouncedSearch) next.search = debouncedSearch
    setSearchParams(next, { replace: true })
  }, [debouncedSearch, setSearchParams])

  const { data: usersData, isLoading: usersLoading, error: usersError } = useQuery({
    queryKey: ['admin-support-users', debouncedSearch, typeFilter, statusFilter],
    queryFn:  () => adminApi.getUsers({
      search:    debouncedSearch || undefined,
      page_size: 20,
      user_type: typeFilter   !== 'All' ? typeFilter   : undefined,
      status:    statusFilter !== 'All' ? statusFilter : undefined,
    }),
    staleTime: 30_000,
  })
  const users = usersData?.data?.items ?? []
  const total = usersData?.data?.total ?? 0

  useEffect(() => {
    if (users.length === 1 && search === initialSearch) setSelectedUser(users[0])
  }, [users, search, initialSearch])

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ['admin-user-detail', selectedUser?.user_id],
    queryFn:  () => adminApi.getUserDetail(selectedUser.user_id),
    enabled:  !!selectedUser,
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

  const resetPwMutation     = mutation(() => adminApi.sendPasswordReset(selectedUser.user_id), 'Password reset email queued')
  const verifyEmailMutation = mutation(() => adminApi.verifyEmail(selectedUser.user_id), 'Email manually verified')
  const changeEmailMutation = mutation(() => adminApi.changeEmail(selectedUser.user_id, { new_email: newEmail, reason: emailReason }), 'Email updated')
  const banMutation         = mutation(() => adminApi.setUserStatus(selectedUser.user_id, { is_active: !detail?.is_active, reason: 'Admin action' }), detail?.is_active ? 'User banned' : 'User restored')
  const disableMfaMutation  = mutation(() => adminApi.disableMfa(selectedUser.user_id), 'MFA disabled')
  const removeKycMutation   = mutation(() => adminApi.removeKyc(selectedUser.user_id), 'KYC data removed')
  const deleteUserMutation  = mutation(() => adminApi.deleteUser(selectedUser.user_id), 'User permanently deleted')
  const softDeleteUserMutation = mutation(() => adminApi.softDeleteUser(selectedUser.user_id), 'User soft-deleted')

  const abuseMutation = useMutation({
    mutationFn: (delta) => adminApi.adjustAbuseScore(selectedUser.user_id, { delta, reason: 'Admin adjustment' }),
    onSuccess:  (_, delta) => { toast.success(`Abuse score ${delta > 0 ? 'increased' : 'decreased'}`); qc.invalidateQueries(['admin-user-detail', selectedUser?.user_id]) },
    onError:    err => toast.error(err.response?.data?.detail || 'Adjustment failed'),
  })

  const showResults = true

  return (
    <div className="space-y-6 pb-12">
      <PageHeader title="User Support" subtitle="Search and manage platform users." />

      {/* ── Horizontal search + filter bar ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
          <input
            className="input w-full pl-9"
            placeholder="Search by email or username…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* User type filter */}
        <div className="relative">
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="input pr-8 cursor-pointer min-w-[140px]"
            style={selectStyle}
          >
            <option value="All">All types</option>
            <option value="RESEARCHER">Researcher</option>
            <option value="ORG_MEMBER">Org Member</option>
            <option value="STAFF">Staff</option>
            <option value="ADMIN">Admin</option>
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
        </div>

        {/* Status filter */}
        <div className="relative">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="input pr-8 cursor-pointer min-w-[130px]"
            style={selectStyle}
          >
            <option value="All">All statuses</option>
            <option value="active">Active</option>
            <option value="banned">Banned</option>
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
        </div>

        <button onClick={() => setDebouncedSearch(search.trim())} className="btn btn-primary flex items-center gap-2 text-xs shrink-0">
          <Search size={13} /> Search
        </button>
      </div>

      {/* ── Results row ── */}
      {/* Results */}
      <div>
        {usersLoading ? (
          <div className="flex items-center gap-2 py-3"><LoadingSpinner size="sm" /><span className="text-xs text-gray-500">Loading users…</span></div>
        ) : usersError ? (
          <div className="flex items-center gap-2 py-3 text-red-400 text-xs">
            <AlertTriangle size={13} /> Failed to load users — {usersError?.response?.data?.detail || 'check your connection'}
          </div>
        ) : users.length === 0 ? (
          <p className="text-xs text-gray-500 py-3">No users found{search || typeFilter !== 'All' || statusFilter !== 'All' ? ' matching your filters' : ''}.</p>
        ) : (
          <div>
            <p className="text-xs text-gray-500 mb-3">{total} user{total !== 1 ? 's' : ''}</p>
            <div className="flex flex-wrap gap-2">
              {users.map(u => (
                <button
                  key={u.user_id}
                  onClick={() => setSelectedUser(u)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all ${
                    selectedUser?.user_id === u.user_id
                      ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300'
                      : 'bg-white/[0.02] border-white/5 text-gray-300 hover:border-white/15 hover:text-white'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-indigo-600/40 flex items-center justify-center text-[10px] font-semibold text-indigo-300 shrink-0">
                    {(u.full_name || u.username || '?').charAt(0).toUpperCase()}
                  </div>
                  <span className="font-medium">{u.username || u.full_name}</span>
                  <span className="text-gray-500 hidden sm:inline">{u.email}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Detail panel ── */}
      {!selectedUser ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
          <LifeBuoy className="h-12 w-12 text-indigo-500/20 mb-3" />
          <p className="text-sm font-semibold text-white">Select a user</p>
          <p className="text-xs text-gray-500 mt-1">Search above and click a result to manage their account</p>
        </div>
      ) : detailLoading ? (
        <div className="flex items-center gap-3 py-16 justify-center">
          <LoadingSpinner /><span className="text-sm text-gray-400">Loading profile…</span>
        </div>
      ) : detail ? (
        <div className="space-y-4">

          {/* Profile card */}
          <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] overflow-hidden">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 border-b border-white/5 bg-indigo-500/5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white text-lg font-semibold shrink-0">
                  {(detail.full_name || detail.username || '?').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{detail.full_name}</span>
                    {detail.is_verified && <CheckCircle size={13} className="text-emerald-400" />}
                    <StatusBadge status={detail.is_active ? 'ACTIVE' : 'SUSPENDED'} />
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-gray-400">{detail.email}</span>
                    <span className="text-gray-600">·</span>
                    <span className="text-xs text-gray-500">@{detail.username}</span>
                    <span className="text-gray-600">·</span>
                    <span className="text-xs text-indigo-400 font-semibold">{detail.user_type?.replace('_', ' ')}</span>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-gray-600 font-mono shrink-0">{detail.user_id}</p>
            </div>

            {/* Status grid */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-4">
              {[
                { label: 'Email', val: detail.is_verified ? 'Verified' : 'Unverified', ok: detail.is_verified, icon: Mail },
                { label: 'Phone', val: detail.phone_verified ? (detail.phone_number || 'Linked') : 'Not linked', ok: detail.phone_verified, icon: Phone },
                { label: '2FA',   val: detail.mfa_enabled ? `On · ${detail.mfa_method || 'TOTP'}` : 'Off', ok: detail.mfa_enabled, icon: Lock },
                { label: 'KYC',   val: (detail.kyc_status || 'NOT_SUBMITTED').replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()), ok: detail.kyc_status === 'APPROVED', icon: Shield },
              ].map(({ label, val, ok, icon: Icon }) => (
                <div key={label} className={`flex items-center gap-3 px-3 py-3 rounded-xl border ${ok ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-white/5 bg-white/[0.02]'}`}>
                  <Icon size={14} className={ok ? 'text-emerald-400 shrink-0' : 'text-gray-600 shrink-0'} />
                  <div>
                    <p className="text-[11px] text-gray-500">{label}</p>
                    <p className={`text-xs font-semibold ${ok ? 'text-emerald-400' : 'text-gray-400'}`}>{val}</p>
                  </div>
                </div>
              ))}

              {/* Abuse score box */}
              {(() => {
                const score = detail.abuse_score ?? 0
                const risk  = riskLevel(score)
                return (
                  <div className={`flex items-center gap-3 px-3 py-3 rounded-xl border ${risk.bg} ${risk.border}`}>
                    <ShieldAlert size={14} className={`${risk.color} shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-[11px] text-gray-500">Abuse</p>
                        <span className={`text-[10px] font-bold ${risk.color}`}>{risk.label}</span>
                      </div>
                      <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden mb-1.5">
                        <div className={`h-full ${risk.bar} rounded-full transition-all`} style={{ width: `${Math.min(score, 100)}%` }} />
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => abuseMutation.mutate(-5)} disabled={abuseMutation.isPending || score <= 0} className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 text-gray-400 disabled:opacity-30 transition-colors">−5</button>
                        <span className="text-xs font-semibold text-white flex-1 text-center">{score}</span>
                        <button onClick={() => abuseMutation.mutate(5)} disabled={abuseMutation.isPending} className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 text-gray-400 transition-colors">+5</button>
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2 px-4 pb-4">
              <button onClick={() => setModal('reset-pw')} className="btn btn-secondary text-xs flex items-center gap-1.5"><RefreshCw size={12} /> Reset Password</button>
              {!detail.is_verified && <button onClick={() => setModal('verify-email')} className="btn btn-secondary text-xs flex items-center gap-1.5 text-emerald-400 border-emerald-500/20"><CheckCircle size={12} /> Verify Email</button>}
              <button onClick={() => setModal('change-email')} className="btn btn-secondary text-xs flex items-center gap-1.5"><Mail size={12} /> Change Email</button>
              {detail.mfa_enabled && <button onClick={() => setModal('disable-mfa')} className="btn btn-secondary text-xs flex items-center gap-1.5"><Lock size={12} /> Disable 2FA</button>}
              {detail.kyc_status && detail.kyc_status !== 'NOT_SUBMITTED' && (
                <button onClick={() => setModal('remove-kyc')} className="btn btn-secondary text-xs flex items-center gap-1.5 text-amber-400 border-amber-500/20"><Shield size={12} /> Remove KYC</button>
              )}
              <button onClick={() => setModal('ban')} className={`btn text-xs flex items-center gap-1.5 ${detail.is_active ? 'btn-secondary text-red-400 border-red-500/20' : 'btn-primary'}`}>
                <Ban size={12} /> {detail.is_active ? 'Ban User' : 'Restore'}
              </button>
              <button onClick={() => setModal('soft-delete-user')} className="btn btn-secondary text-xs flex items-center gap-1.5 ml-auto text-orange-400 border-orange-500/20"><Trash2 size={12} /> Soft Delete</button>
              <button onClick={() => setModal('delete-user')} className="btn btn-danger text-xs flex items-center gap-1.5"><Trash2 size={12} /> Hard Delete</button>
            </div>
          </div>

          {/* Activity log */}
          <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/5">
              <div className="flex items-center gap-2">
                <Activity size={13} className="text-gray-500" />
                <span className="text-sm font-semibold text-white">Activity Log</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs text-gray-500">Live</span>
              </div>
            </div>
            <div className="p-4">
              {detail.recent_activity.length === 0 ? (
                <p className="text-xs text-gray-600 text-center py-8">No activity recorded.</p>
              ) : (
                <div className="space-y-1">
                  {detail.recent_activity.map((a, i) => (
                    <div key={i} className="flex items-center gap-4 py-2 px-3 rounded-lg hover:bg-white/[0.03] transition-colors">
                      <span className="text-[11px] text-gray-600 w-36 shrink-0">
                        {new Date(a.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap ${actionColor(a.action)}`}>
                        {a.action.replace(/_/g, ' ').toLowerCase()}
                      </span>
                      <span className="text-xs text-gray-400 truncate">
                        {a.target_entity}
                        {a.metadata && <span className="text-gray-600 ml-2">— {JSON.stringify(a.metadata).slice(0, 50)}</span>}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* ── Modals — rendered via portal to escape Framer Motion transform context ── */}
      {modal && createPortal(
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4">
          <div className="bg-[#0f1011] border border-white/10 rounded-2xl p-5 max-w-sm w-full space-y-4 shadow-2xl">

            {modal === 'reset-pw' && (
              <>
                <div className="text-center space-y-1">
                  <RefreshCw size={20} className="text-indigo-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">Send Password Reset</p>
                  <p className="text-xs text-gray-500">A reset email will be sent to <span className="text-white">{detail?.email}</span>.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-secondary text-xs" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn btn-primary text-xs" disabled={resetPwMutation.isPending} onClick={() => resetPwMutation.mutate()}>
                    {resetPwMutation.isPending ? 'Sending…' : 'Send'}
                  </button>
                </div>
              </>
            )}

            {modal === 'verify-email' && (
              <>
                <div className="text-center space-y-1">
                  <CheckCircle size={20} className="text-emerald-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">Verify Email Manually</p>
                  <p className="text-xs text-gray-500">Bypass the email confirmation step for this user?</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-secondary text-xs" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn btn-primary text-xs bg-emerald-600 hover:bg-emerald-500" disabled={verifyEmailMutation.isPending} onClick={() => verifyEmailMutation.mutate()}>
                    {verifyEmailMutation.isPending ? 'Verifying…' : 'Verify'}
                  </button>
                </div>
              </>
            )}

            {modal === 'change-email' && (
              <>
                <p className="text-sm font-semibold text-white">Change Email</p>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-gray-500 ml-1">New email address</label>
                    <input className="input w-full" placeholder="new@email.com" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-gray-500 ml-1">Reason</label>
                    <input className="input w-full" placeholder="User request / typo fix…" value={emailReason} onChange={e => setEmailReason(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-secondary text-xs" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn btn-primary text-xs" disabled={changeEmailMutation.isPending || !newEmail || !emailReason} onClick={() => changeEmailMutation.mutate()}>
                    {changeEmailMutation.isPending ? 'Saving…' : 'Update'}
                  </button>
                </div>
              </>
            )}

            {modal === 'ban' && (
              <>
                <div className="text-center space-y-1">
                  <Ban size={20} className={detail?.is_active ? 'text-red-400 mx-auto' : 'text-emerald-400 mx-auto'} />
                  <p className="text-sm font-semibold text-white">{detail?.is_active ? 'Ban Account' : 'Restore Account'}</p>
                  <p className="text-xs text-gray-500">
                    {detail?.is_active ? `This will lock ${detail?.full_name} out of the platform.` : `This will restore access for ${detail?.full_name}.`}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-secondary text-xs" onClick={() => setModal(null)}>Cancel</button>
                  <button className={`btn text-xs text-white ${detail?.is_active ? 'bg-red-600 hover:bg-red-500 border-red-600' : 'btn-primary'}`} disabled={banMutation.isPending} onClick={() => banMutation.mutate()}>
                    {banMutation.isPending ? 'Saving…' : (detail?.is_active ? 'Ban' : 'Restore')}
                  </button>
                </div>
              </>
            )}

            {modal === 'disable-mfa' && (
              <>
                <div className="text-center space-y-1">
                  <Lock size={20} className="text-amber-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">Disable 2FA</p>
                  <p className="text-xs text-gray-500">This will remove all two-factor authentication methods for this user.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-secondary text-xs" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn btn-primary text-xs" disabled={disableMfaMutation.isPending} onClick={() => disableMfaMutation.mutate()}>
                    {disableMfaMutation.isPending ? 'Disabling…' : 'Confirm'}
                  </button>
                </div>
              </>
            )}

            {modal === 'remove-kyc' && (
              <>
                <div className="text-center space-y-1">
                  <Shield size={20} className="text-amber-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">Remove KYC Data</p>
                  <p className="text-xs text-gray-500">This will permanently delete all identity verification data for <span className="text-white">{detail?.full_name}</span>. They will need to re-submit KYC.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-secondary text-xs" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn text-xs bg-amber-600 hover:bg-amber-500 text-white border-amber-600" disabled={removeKycMutation.isPending} onClick={() => removeKycMutation.mutate()}>
                    {removeKycMutation.isPending ? 'Removing…' : 'Remove KYC'}
                  </button>
                </div>
              </>
            )}

            {modal === 'delete-user' && (
              <>
                <div className="text-center space-y-1">
                  <Trash2 size={20} className="text-red-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">Delete User</p>
                  <p className="text-xs text-gray-500">Are you sure you want to permanently delete <span className="text-white">{detail?.full_name}</span>? This cannot be undone.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-secondary text-xs" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn btn-danger text-xs" disabled={deleteUserMutation.isPending} onClick={() => deleteUserMutation.mutate()}>
                    {deleteUserMutation.isPending ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </>
            )}

            {modal === 'soft-delete-user' && (
              <>
                <div className="text-center space-y-1">
                  <Trash2 size={20} className="text-orange-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">Soft Delete User</p>
                  <p className="text-xs text-gray-500">Are you sure you want to deactivate <span className="text-white">{detail?.full_name}</span>? Their data will remain in the system.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-secondary text-xs" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn text-xs bg-orange-600 hover:bg-orange-500 text-white border-orange-600" disabled={softDeleteUserMutation.isPending} onClick={() => softDeleteUserMutation.mutate()}>
                    {softDeleteUserMutation.isPending ? 'Deleting…' : 'Soft Delete'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
