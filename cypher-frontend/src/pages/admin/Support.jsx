import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { LifeBuoy, Search, Shield, Mail, RefreshCw, Ban } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState, StatusBadge } from '../../components/common'
import { toast } from 'react-toastify'

export default function Support() {
  const [search, setSearch] = useState('')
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

  const resetPwMutation = mutation(
    () => adminApi.sendPasswordReset(selectedUser.user_id),
    'Password reset email queued'
  )
  const verifyEmailMutation = mutation(
    () => adminApi.verifyEmail(selectedUser.user_id),
    'Email manually verified'
  )
  const changeEmailMutation = mutation(
    () => adminApi.changeEmail(selectedUser.user_id, { new_email: newEmail, reason: emailReason }),
    'Email updated and verification sent'
  )
    const banMutation = mutation(
      () => adminApi.setUserStatus(selectedUser.user_id, {
        is_active: detail?.is_active === false,
        reason: 'Admin action from Support page',
      }),
      detail?.is_active ? 'User banned' : 'User unbanned'
    )
    const disableMfaMutation = mutation(
      () => adminApi.disableMfa(selectedUser.user_id),
      'MFA disabled for user'
    )
    const removeKycMutation = mutation(
      () => adminApi.removeKyc(selectedUser.user_id),
      'User KYC info removed'
    )
    const deleteUserMutation = mutation(
      () => adminApi.deleteUser(selectedUser.user_id),
      'User deleted successfully'
    )

  return (
    <div className="space-y-6">
      <PageHeader title="User Support" subtitle="Search and assist individual users" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Search panel */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              className="input w-full pl-9"
              placeholder="Search by name or email…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {usersLoading && <div className="flex justify-center py-4"><LoadingSpinner /></div>}
          {!usersLoading && search.length >= 2 && users.length === 0 && (
            <p className="text-gray-500 text-sm text-center py-4">No users found</p>
          )}
          <div className="space-y-2">
            {users.map(u => (
              <button
                key={u.user_id}
                onClick={() => setSelectedUser(u)}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  selectedUser?.user_id === u.user_id
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-white/10 hover:border-white/20 bg-white/5'
                }`}
              >
                <div className="text-white text-sm font-medium">{u.full_name}</div>
                <div className="text-gray-400 text-xs">{u.email}</div>
                <div className="text-gray-500 text-xs mt-0.5">{u.user_type} · {u.is_active ? 'Active' : 'Banned'}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className="lg:col-span-2">
          {!selectedUser ? (
            <div className="card flex flex-col items-center justify-center py-16 text-center">
              <LifeBuoy className="h-12 w-12 text-gray-600 mb-3" />
              <p className="text-gray-400">Search and select a user to view their profile</p>
            </div>
          ) : detailLoading ? (
            <div className="card flex justify-center py-16"><LoadingSpinner size="lg" /></div>
          ) : detail ? (
            <div className="space-y-4">
              {/* Profile */}
              <div className="card space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-white font-semibold text-lg">{detail.full_name}</h3>
                    <p className="text-gray-400 text-sm">{detail.email}</p>
                    <p className="text-gray-500 text-xs">@{detail.username} · {detail.user_type}</p>
                  </div>
                  <StatusBadge status={detail.is_active ? 'ACTIVE' : 'SUSPENDED'} />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  {[
                    { label: 'Email Verified', val: detail.is_verified ? '✓' : '✗', ok: detail.is_verified },
                    { label: 'Phone', val: detail.phone_verified ? (detail.phone_number || 'Verified') : '✗', ok: detail.phone_verified },
                    { label: 'MFA Enabled', val: detail.mfa_enabled ? '✓' : '✗', ok: detail.mfa_enabled },
                    { label: 'KYC Status', val: detail.kyc_status?.replace(/_/g, ' ') || 'NONE', ok: detail.kyc_status === 'APPROVED' },
                    { label: 'Abuse Score', val: detail.abuse_score, ok: detail.abuse_score < 40 },
                  ].map(({ label, val, ok }) => (
                    <div key={label} className="bg-white/5 rounded-lg p-3">
                      <div className={`text-sm md:text-lg font-bold truncate ${ok ? 'text-green-400' : 'text-red-400'}`}>{val}</div>
                      <div className="text-gray-500 text-xs mt-0.5">{label}</div>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                  <button
                    className="btn-secondary text-xs flex items-center gap-1"
                    onClick={() => setModal('reset-pw')}
                  >
                    <RefreshCw className="h-3 w-3" /> Send Password Reset
                  </button>
                  {!detail.is_verified && (
                    <button
                      className="btn-secondary text-xs flex items-center gap-1"
                      onClick={() => setModal('verify-email')}
                    >
                      <Mail className="h-3 w-3" /> Manually Verify Email
                    </button>
                  )}
                  <button
                    className="btn-secondary text-xs flex items-center gap-1"
                    onClick={() => setModal('change-email')}
                  >
                    <Mail className="h-3 w-3" /> Change Email
                  </button>
                  <button
                    className={`text-xs flex items-center gap-1 ${detail.is_active ? 'btn-secondary text-red-400' : 'btn-primary'}`}
                    onClick={() => setModal('ban')}
                  >
                    <Ban className="h-3 w-3" /> {detail.is_active ? 'Ban User' : 'Unban User'}
                  </button>
                  {detail.mfa_enabled && (
                    <button
                      className="btn-secondary text-xs flex items-center gap-1"
                      onClick={() => setModal('disable-mfa')}
                    >
                      <Shield className="h-3 w-3" /> Disable 2FA
                    </button>
                  )}
                  {detail.kyc_status && detail.kyc_status !== 'NOT_SUBMITTED' && (
                    <button
                      className="btn-secondary text-xs flex items-center gap-1 text-orange-400 border-orange-500/30"
                      onClick={() => setModal('remove-kyc')}
                    >
                      <Ban className="h-3 w-3" /> Remove KYC
                    </button>
                  )}
                  <button
                    className="btn-danger text-xs flex items-center gap-1"
                    onClick={() => setModal('delete-user')}
                  >
                    <Ban className="h-3 w-3" /> Delete User
                  </button>
                </div>
              </div>

              {/* Recent activity */}
              <div className="card">
                <h4 className="text-white font-medium text-sm mb-3">Recent Activity</h4>
                {detail.recent_activity.length === 0 ? (
                  <p className="text-gray-500 text-xs">No recent activity</p>
                ) : (
                  <div className="space-y-2">
                    {detail.recent_activity.map((a, i) => (
                      <div key={i} className="flex justify-between items-center text-xs">
                        <code className="text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">{a.action}</code>
                        <span className="text-gray-500">{a.target_entity}</span>
                        <span className="text-gray-600">{new Date(a.timestamp).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Modals */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="card max-w-md w-full mx-4 space-y-4">
            {modal === 'reset-pw' && (
              <>
                <h3 className="text-white font-semibold">Send Password Reset</h3>
                <p className="text-gray-400 text-sm">Send a password reset email to <strong className="text-white">{detail?.email}</strong>?</p>
                <div className="flex justify-end gap-3">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-primary" disabled={resetPwMutation.isPending} onClick={() => resetPwMutation.mutate()}>
                    {resetPwMutation.isPending ? 'Sending…' : 'Send Reset Email'}
                  </button>
                </div>
              </>
            )}
            {modal === 'verify-email' && (
              <>
                <h3 className="text-white font-semibold">Manually Verify Email</h3>
                <p className="text-gray-400 text-sm">Mark <strong className="text-white">{detail?.email}</strong> as verified without requiring a link click?</p>
                <div className="flex justify-end gap-3">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-primary" disabled={verifyEmailMutation.isPending} onClick={() => verifyEmailMutation.mutate()}>
                    {verifyEmailMutation.isPending ? 'Verifying…' : 'Verify Email'}
                  </button>
                </div>
              </>
            )}
            {modal === 'change-email' && (
              <>
                <h3 className="text-white font-semibold">Change Email Address</h3>
                <input className="input w-full" placeholder="New email address" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
                <input className="input w-full" placeholder="Reason for change" value={emailReason} onChange={e => setEmailReason(e.target.value)} />
                <div className="flex justify-end gap-3">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-primary" disabled={changeEmailMutation.isPending || !newEmail || !emailReason}
                    onClick={() => changeEmailMutation.mutate()}>
                    {changeEmailMutation.isPending ? 'Saving…' : 'Update Email'}
                  </button>
                </div>
              </>
            )}
            {modal === 'ban' && (
              <>
                <h3 className="text-white font-semibold">{detail?.is_active ? 'Ban' : 'Unban'} User</h3>
                <p className="text-gray-400 text-sm">
                  {detail?.is_active
                    ? `Ban ${detail?.full_name}? They will lose platform access immediately.`
                    : `Restore access for ${detail?.full_name}?`}
                </p>
                <div className="flex justify-end gap-3">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button
                    className={detail?.is_active ? 'btn-danger' : 'btn-primary'}
                    disabled={banMutation.isPending}
                    onClick={() => banMutation.mutate()}
                  >
                    {banMutation.isPending ? 'Saving…' : (detail?.is_active ? 'Ban User' : 'Unban User')}
                  </button>
                </div>
              </>
            )}
            {modal === 'disable-mfa' && (
              <>
                <h3 className="text-white font-semibold">Disable 2FA</h3>
                <p className="text-gray-400 text-sm">
                  Turn off MFA for <strong className="text-white">{detail?.full_name}</strong>? They will be able to log in with just their password.
                </p>
                <div className="flex justify-end gap-3">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-primary" disabled={disableMfaMutation.isPending} onClick={() => disableMfaMutation.mutate()}>
                    {disableMfaMutation.isPending ? 'Disabling…' : 'Disable MFA'}
                  </button>
                </div>
              </>
            )}
            {modal === 'remove-kyc' && (
              <>
                <h3 className="text-white font-semibold">Remove KYC</h3>
                <p className="text-gray-400 text-sm">
                  Delete KYC identity info for <strong className="text-white">{detail?.full_name}</strong>? This resets their verification status.
                </p>
                <div className="flex justify-end gap-3">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-danger" disabled={removeKycMutation.isPending} onClick={() => removeKycMutation.mutate()}>
                    {removeKycMutation.isPending ? 'Removing…' : 'Remove KYC'}
                  </button>
                </div>
              </>
            )}
            {modal === 'delete-user' && (
              <>
                <h3 className="text-white font-semibold">Delete User</h3>
                <p className="text-gray-400 text-sm">
                  Permenently soft-delete <strong className="text-white">{detail?.full_name}</strong>? This action will disable their account structure.
                </p>
                <div className="flex justify-end gap-3">
                  <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                  <button className="btn-danger" disabled={deleteUserMutation.isPending} onClick={() => deleteUserMutation.mutate()}>
                    {deleteUserMutation.isPending ? 'Deleting…' : 'Confirm Delete'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
