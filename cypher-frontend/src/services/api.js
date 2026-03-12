import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      const refreshToken = localStorage.getItem('refresh_token')
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${BASE_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          })
          localStorage.setItem('access_token', data.access_token)
          localStorage.setItem('refresh_token', data.refresh_token)
          original.headers.Authorization = `Bearer ${data.access_token}`
          return api(original)
        } catch {
          localStorage.clear()
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  refresh: (refreshToken) => api.post('/auth/refresh', { refresh_token: refreshToken }),
  me: () => api.get('/auth/me'),
  enable2fa: () => api.post('/auth/2fa/enable'),
  verify2fa: (secret, code) => api.post('/auth/2fa/verify', { secret, code }),
  disable2fa: (secret, code) => api.post('/auth/2fa/disable', { secret, code }),
}

// ── Programs ──────────────────────────────────────────────────────────────────
export const programsApi = {
  list: (params) => api.get('/programs', { params }),
  get: (id) => api.get(`/programs/${id}`),
  create: (data) => api.post('/programs', data),
  update: (id, data) => api.patch(`/programs/${id}`, data),
  delete: (id) => api.delete(`/programs/${id}`),
  addScope: (id, data) => api.post(`/programs/${id}/scope`, data),
}

// ── Reports ───────────────────────────────────────────────────────────────────
export const reportsApi = {
  list: (params) => api.get('/reports', { params }),
  get: (id) => api.get(`/reports/${id}`),
  submit: (data) => api.post('/reports', data),
  triage: (id, data) => api.patch(`/reports/${id}/triage`, data),
  accept: (id) => api.patch(`/reports/${id}/accept`),
  resolve: (id) => api.patch(`/reports/${id}/resolve`),
  dispute: (id, reason) => api.post(`/reports/${id}/dispute`, { reason }),
}

// ── Organizations ─────────────────────────────────────────────────────────────
export const orgsApi = {
  list: () => api.get('/organizations'),
  get: (id) => api.get(`/organizations/${id}`),
  create: (data) => api.post('/organizations', data),
  update: (id, data) => api.patch(`/organizations/${id}`, data),
  verify: (id) => api.patch(`/organizations/${id}/verify`),
}

// ── Payments ──────────────────────────────────────────────────────────────────
export const paymentsApi = {
  deposit: (data) => api.post('/payments/deposit', data),
  awardBounty: (data) => api.post('/payments/award-bounty', data),
}

// ── Wallet & Withdrawals ──────────────────────────────────────────────────────
export const walletApi = {
  balance: () => api.get('/withdrawals/balance'),
  withdrawals: () => api.get('/withdrawals'),
  requestWithdrawal: (data) => api.post('/withdrawals', data),
  processWithdrawal: (id, status) => api.patch(`/withdrawals/${id}`, { status }),
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminApi = {
  stats: () => api.get('/admin/stats'),
  users: (params) => api.get('/admin/users', { params }),
  deactivateUser: (id) => api.patch(`/admin/users/${id}/deactivate`),
  pendingDocs: () => api.get('/admin/documents'),
  decideDoc: (id, status) => api.patch(`/admin/documents/${id}`, { verification_status: status }),
  disputes: (status) => api.get('/admin/disputes', { params: { status } }),
  resolveDispute: (id, verdict, status) => api.patch(`/admin/disputes/${id}/resolve`, { verdict, status }),
  auditLogs: (params) => api.get('/admin/audit-logs', { params }),
  pendingWithdrawals: () => api.get('/admin/withdrawals/pending'),
}

export default api
