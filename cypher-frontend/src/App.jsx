import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'

import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ProgramsPage from './pages/ProgramsPage'

import ResearcherDashboard, { SubmitReportPage, MyReportsPage, WalletPage } from './pages/ResearcherDashboard'
import OrgDashboard, { OrgProgramsPage, CreateProgramPage, OrgReportsPage, OrgPaymentsPage } from './pages/OrgDashboard'
import AdminDashboard, { AdminHomePage, AdminUsersPage, AdminAuditPage, AdminWithdrawalsPage, AdminDisputesPage } from './pages/AdminDashboard'

function ProtectedRoute({ children, roles }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.some(r => user.roles?.includes(r))) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/programs" element={<ProgramsPage />} />

        {/* Researcher */}
        <Route path="/researcher" element={<ProtectedRoute><ResearcherDashboard /></ProtectedRoute>}>
          <Route index element={<MyReportsPage />} />
          <Route path="reports" element={<MyReportsPage />} />
          <Route path="submit" element={<SubmitReportPage />} />
          <Route path="wallet" element={<WalletPage />} />
          <Route path="profile" element={<div style={{padding:'2rem',color:'#64748b'}}>Profile page coming soon</div>} />
        </Route>

        {/* Organization */}
        <Route path="/org" element={<ProtectedRoute roles={['Organization','Admin']}><OrgDashboard /></ProtectedRoute>}>
          <Route index element={<OrgProgramsPage />} />
          <Route path="programs" element={<OrgProgramsPage />} />
          <Route path="programs/new" element={<CreateProgramPage />} />
          <Route path="reports" element={<OrgReportsPage />} />
          <Route path="payments" element={<OrgPaymentsPage />} />
        </Route>

        {/* Admin */}
        <Route path="/admin" element={<ProtectedRoute roles={['Admin']}><AdminDashboard /></ProtectedRoute>}>
          <Route index element={<AdminHomePage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="audit" element={<AdminAuditPage />} />
          <Route path="withdrawals" element={<AdminWithdrawalsPage />} />
          <Route path="disputes" element={<AdminDisputesPage />} />
          <Route path="documents" element={<div style={{padding:'2rem',color:'#64748b'}}>Documents page</div>} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<div style={{color:'#64748b',padding:'2rem'}}>Loading...</div>}>
          <AppRoutes />
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  )
}
