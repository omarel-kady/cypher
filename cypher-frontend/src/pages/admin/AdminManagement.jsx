import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Shield, Plus, UserPlus, Trash, ShieldCheck } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common'
import { toast } from 'react-toastify'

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
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <PageHeader 
          title="Staff Management (Super Admin)" 
          subtitle={`Manage system administrators and support/triage teams`} 
        />
        <button className="btn-primary flex items-center gap-2" onClick={() => setModalOpen(true)}>
          <UserPlus className="h-4 w-4" /> Add Staff Member
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Administrators */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 mb-2 border-b border-white/10 pb-3">
            <ShieldCheck className="h-5 w-5 text-indigo-400" />
            <h3 className="text-white font-semibold">Administrators</h3>
          </div>
          {isLoading ? (
            <div className="flex justify-center py-6"><LoadingSpinner /></div>
          ) : admins.length === 0 ? (
            <EmptyState icon={Shield} title="No Administrators Found" description="There are no administrators." />
          ) : (
            <div className="space-y-2">
              {admins.map(admin => (
                <div key={admin.admin_id} className="flex justify-between items-center p-3 rounded-lg bg-white/5 border border-white/10">
                  <div>
                    <div className="text-white font-medium text-sm">{admin.full_name}</div>
                    <div className="text-gray-400 text-xs">{admin.email}</div>
                  </div>
                  <div className="text-indigo-400 text-xs font-bold bg-indigo-500/10 px-2 py-1 rounded">
                    {admin.admin_level}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Staff / Triage */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 mb-2 border-b border-white/10 pb-3">
            <Shield className="h-5 w-5 text-indigo-400" />
            <h3 className="text-white font-semibold">Staff & Triage Team</h3>
          </div>
          {isLoading ? (
            <div className="flex justify-center py-6"><LoadingSpinner /></div>
          ) : staff.length === 0 ? (
            <EmptyState icon={Shield} title="No Staff Found" description="There are no staff members." />
          ) : (
            <div className="space-y-2">
              {staff.map(s => (
                <div key={s.staff_id} className="flex justify-between items-center p-3 rounded-lg bg-white/5 border border-white/10">
                  <div>
                    <div className="text-white font-medium text-sm">{s.full_name}</div>
                    <div className="text-gray-400 text-xs">{s.email}</div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <div className="text-gray-300 text-xs font-bold bg-gray-500/20 px-2 py-1 rounded">
                      {s.staff_type}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="card max-w-md w-full mx-4 space-y-4">
            <h3 className="text-white font-semibold">Add New Staff Member</h3>
            <p className="text-gray-400 text-xs">Create a new support or triage staff member to handle platform operations.</p>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Full Name</label>
                <input required className="input w-full" value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Email</label>
                <input required type="email" className="input w-full" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Password</label>
                <input required type="password" minLength={8} className="input w-full" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Role / Team</label>
                <select className="input w-full" value={formData.staff_type} onChange={e => setFormData({ ...formData, staff_type: e.target.value })}>
                  <option value="TRIAGE">Triage Team (Trigger)</option>
                  <option value="SUPPORT">Support Team</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={createStaffMutation.isPending}>
                  {createStaffMutation.isPending ? 'Creating…' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
