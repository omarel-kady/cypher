import { useEffect, useState } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useAuthStore } from './store/authStore';
import { useThemeStore } from './store/themeStore';
import { useLanguageStore } from './store/languageStore';
import { apiBaseUrl, chatbotApi, orgsApi, usersApi, walletApi } from './api';
import { authChannel } from './utils/authChannel';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useTranslation } from 'react-i18next';

// Animation System
import { AnimationProvider, PageLoader } from './components/animation';

// Public Pages
import Home from './pages/public/Home';
import AboutUs from './pages/public/AboutUs';
import FAQ from './pages/public/FAQ';
import Privacy from './pages/public/Privacy';
import Terms from './pages/public/Terms';
import ExploreHome from './pages/public/ExploreHome';
import ResearcherInfo from './pages/public/ResearcherInfo';
import OrganizationInfo from './pages/public/OrganizationInfo';
import CypherAIDemo from './pages/public/CypherAIDemo';

// Global Nav
import GlobalNavDock from './components/GlobalNavDock';

// Layouts
import { ResearcherLayout, OrgLayout, TriageLayout, AdminLayout } from './layouts/DashboardLayout';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import MFA from './pages/auth/MFA';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import VerifyEmail from './pages/auth/VerifyEmail';

// Org Pages
import OrgDashboard from './pages/org/Dashboard';
import OrgDocuments from './pages/org/Documents';
import OrgOnboarding from './pages/org/OrgOnboarding';
import TeamManagement from './pages/org/TeamManagement';
import OrgProgramList from './pages/org/programs/ProgramList';
import CreateProgram from './pages/org/programs/CreateProgram';
import EditProgram from './pages/org/programs/EditProgram';
import OrgApplicationList from './pages/org/applications/ApplicationList';
import OrgReportReview from './pages/org/reports/ReportReview';
import ProgramActivity from './pages/org/programs/ProgramActivity';
import ProgramAnalytics from './pages/org/programs/ProgramAnalytics';
import VPNManagement from './pages/org/programs/VPNManagement';
import OrgProfile from './pages/org/OrgProfile';

// Researcher Pages
import ResearcherDashboard from './pages/researcher/Dashboard';
import ResearcherProgramList from './pages/researcher/programs/ProgramList';
import ProgramDetail from './pages/researcher/programs/ProgramDetail';
import ResearcherApplicationList from './pages/researcher/applications/ApplicationList';
import ApplicationNDA from './pages/researcher/applications/ApplicationNDA';
import SubmitReport from './pages/researcher/reports/SubmitReport';
import ReportList from './pages/researcher/reports/ReportList';
import ResearcherReportDetail from './pages/researcher/reports/ReportDetail';
import VPNEnvironment from './pages/researcher/testing/VPNEnvironment';
import VPNSetupGuide from './pages/researcher/testing/VPNSetupGuide';
import Onboarding from './pages/researcher/Onboarding';

// Triage Pages
import TriageQueue from './pages/triage/TriageQueue';
import TriageReportDetail from './pages/triage/TriageReportDetail';
import TriageTeamLoad from './pages/triage/TeamLoad';
import TriageMyPerformance from './pages/triage/MyPerformance';
import TriageDashboard from './pages/triage/Dashboard';
import TriageAILogs from './pages/triage/AILogs';
import TriageLeaderDashboard from './pages/triage/TriageLeaderDashboard';
import TriageFinishedReports from './pages/triage/FinishedReports';

// Shared Pages
import Leaderboard from './pages/shared/Leaderboard';

// Financial & Review Pages
import ResearcherWallet from './pages/researcher/wallet/Wallet';
import OrgPayments from './pages/org/payments/Payments';
import InvoiceReview from './pages/org/payments/InvoiceReview';
import EscrowAuthorization from './pages/org/payments/EscrowAuthorization';
import OrgWallet from './pages/org/wallet/Wallet';
import ReviewsAndDisputes from './pages/shared/ReviewsAndDisputes';
import Settings from './pages/shared/Settings';
import MyNotifications from './pages/shared/MyNotifications';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminCommandCenter from './pages/admin/CommandCenter';
import AdminUsers from './pages/admin/Users';
import AdminDocuments from './pages/admin/Documents';
import AdminDisputes from './pages/admin/Disputes';
import AdminVPNDashboard from './pages/admin/VPNDashboard';
import AdminReports from './pages/admin/Reports';
import AdminReportDetail from './pages/admin/ReportDetail';
import AdminKYCList from './pages/admin/KYCList';
import AdminKYCDetail from './pages/admin/KYCDetail';
import AdminOrganizations from './pages/admin/Organizations';
import AdminFinance from './pages/admin/Finance';
import AdminNotifications from './pages/admin/Notifications';
import AdminAuditLogs from './pages/admin/AuditLogs';
import AdminSupport from './pages/admin/Support';
import AdminManagement from './pages/admin/AdminManagement';
import TriggerTeamManagement from './pages/admin/TriggerTeamManagement';
import AbuseManagement from './pages/admin/AbuseManagement';

// Public discovery pages
import ThreatIntelligence from './pages/public/ThreatIntelligence';
import ResearcherProfile from './pages/public/ResearcherProfile';

// Role-aware wrappers so the layout is determined after user data loads,
// avoiding the stale-null user?.user_type race during async hydration.
function ProgramsPage() {
  const { user } = useAuthStore();
  if (!user) return null;
  if (user.user_type === 'RESEARCHER') {
    return <ResearcherLayout><ResearcherProgramList /></ResearcherLayout>;
  }
  return <OrgLayout><OrgProgramList /></OrgLayout>;
}

function ProgramDetailPage() {
  const { user } = useAuthStore();
  if (!user) return null;
  if (user.user_type === 'RESEARCHER') {
    return <ResearcherLayout><ProgramDetail /></ResearcherLayout>;
  }
  return <OrgLayout><ProgramDetail /></OrgLayout>;
}

function InitialRouter() {
  const { token, user, setUser, clearAuth } = useAuthStore();

  useEffect(() => {
    if (!token || user) return;

    let isMounted = true;

    const fetchUser = async () => {
      try {
        const res = await usersApi.getMe();
        if (isMounted) setUser(res.data);
      } catch {
        if (isMounted) clearAuth();
      }
    };

    fetchUser();

    return () => {
      isMounted = false;
    };
  }, [token, user, setUser, clearAuth]);

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/mfa" element={<MFA />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      {/* Researcher Router */}
      <Route path="/researcher/onboarding" element={
        <ProtectedRoute allowedRoles={['RESEARCHER']}>
          <Onboarding />
        </ProtectedRoute>
      } />
      <Route path="/researcher/*" element={
        <ProtectedRoute allowedRoles={['RESEARCHER']}>
          <ResearcherLayout>
            <Routes>
              <Route path="dashboard" element={<ResearcherDashboard />} />
              <Route path="applications" element={<ResearcherApplicationList />} />
              <Route path="applications/:id/nda" element={<ApplicationNDA />} />
              <Route path="reports" element={<ReportList />} />
              <Route path="reports/new" element={<SubmitReport />} />
              <Route path="reports/edit/:id" element={<SubmitReport />} />
              <Route path="reports/:id" element={<ResearcherReportDetail />} />
              <Route path="wallet" element={<ResearcherWallet />} />
              <Route path="vpn" element={<VPNEnvironment />} />
              <Route path="vpn/guide" element={<VPNSetupGuide />} />
              <Route path="reviews" element={<ReviewsAndDisputes />} />
              <Route path="settings" element={<Settings />} />
              <Route path="notifications" element={<MyNotifications />} />
              <Route path="leaderboard" element={<Leaderboard />} />
            </Routes>
          </ResearcherLayout>
        </ProtectedRoute>
      } />

      {/* Org Onboarding (outside the layout guard) */}
      <Route path="/org/onboarding" element={
        <ProtectedRoute allowedRoles={['ORG_MEMBER']}>
          <OrgOnboarding />
        </ProtectedRoute>
      } />

      {/* Org Router */}
      <Route path="/org/*" element={
        <ProtectedRoute allowedRoles={['ORG_MEMBER']}>
          <OrgLayout>
            <Routes>
              <Route path="dashboard" element={<OrgDashboard />} />
              <Route path="team" element={<TeamManagement />} />
              <Route path="programs" element={<OrgProgramList />} />
              <Route path="programs/create" element={<CreateProgram />} />
              <Route path="programs/:id" element={<ProgramDetailPage />} />
              <Route path="programs/:id/edit" element={<EditProgram />} />
              <Route path="programs/:id/activity" element={<ProgramActivity />} />
              <Route path="programs/:id/analytics" element={<ProgramAnalytics />} />
              <Route path="programs/:id/vpn" element={<VPNManagement />} />
              <Route path="applications" element={<OrgApplicationList />} />
              <Route path="reports" element={<OrgReportReview />} />
              <Route path="reports/:id" element={<OrgReportReview />} />
              <Route path="documents" element={<OrgDocuments />} />
              <Route path="wallet" element={<OrgWallet />} />
              <Route path="payments" element={<OrgPayments />} />
              <Route path="payments/invoices/:invoiceId" element={<InvoiceReview />} />
              <Route path="payments/invoices/:invoiceId/pay" element={<EscrowAuthorization />} />
              <Route path="payments/escrow/:invoiceId" element={<EscrowAuthorization />} />
              <Route path="profile" element={<OrgProfile />} />
              <Route path="reviews" element={<ReviewsAndDisputes />} />
              <Route path="settings" element={<Settings />} />
              <Route path="notifications" element={<MyNotifications />} />
            </Routes>
          </OrgLayout>
        </ProtectedRoute>
      } />

      {/* Programs (Shared/Discovery) - role-aware wrapper avoids stale user?.user_type */}
      <Route path="/programs" element={<ProtectedRoute allowedRoles={['RESEARCHER', 'ORG_MEMBER', 'ADMIN']}><ProgramsPage /></ProtectedRoute>} />
      <Route path="/programs/:id" element={<ProtectedRoute><ProgramDetailPage /></ProtectedRoute>} />

      {/* Triage Router */}
      <Route path="/triage/*" element={
        <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
          <TriageLayout>
            <Routes>
              <Route path="dashboard" element={<TriageDashboard />} />
              <Route path="queue" element={<TriageQueue />} />
              <Route path="finished" element={
                user?.user_type === 'ADMIN' || user?.staff?.role === 'LEADER' ? (
                  <TriageFinishedReports />
                ) : (
                  <Navigate to="/triage/dashboard" replace />
                )
              } />
              <Route path="reports/:id" element={<TriageReportDetail />} />
              <Route path="team" element={<TriageTeamLoad />} />
              <Route path="performance" element={<TriageMyPerformance />} />
              <Route path="leader" element={
                user?.user_type === 'ADMIN' || user?.staff?.role === 'LEADER' ? (
                  <TriageLeaderDashboard />
                ) : (
                  <Navigate to="/triage/dashboard" replace />
                )
              } />
              <Route path="ai-logs" element={<TriageAILogs />} />
              <Route path="settings" element={<Settings />} />
              <Route path="notifications" element={<MyNotifications />} />
            </Routes>
          </TriageLayout>
        </ProtectedRoute>
      } />

      {/* Admin Router */}
      <Route path="/admin/*" element={
        <ProtectedRoute allowedRoles={['ADMIN']}>
          <AdminLayout>
            <Routes>
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="command-center" element={<AdminCommandCenter />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="reports/:id" element={<AdminReportDetail />} />
              <Route path="organizations" element={<AdminOrganizations />} />
              <Route path="finance" element={<AdminFinance />} />
              <Route path="documents" element={<AdminDocuments />} />
              <Route path="kyc/:id" element={<AdminKYCDetail />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="disputes" element={<AdminDisputes />} />
              <Route path="notifications" element={<AdminNotifications />} />
              <Route path="audit-logs" element={<AdminAuditLogs />} />
              <Route path="support" element={<AdminSupport />} />
              <Route path="management" element={<AdminManagement />} />
              <Route path="trigger-teams" element={<TriggerTeamManagement />} />
              <Route path="abuse" element={<AbuseManagement />} />
              <Route path="vpn" element={<AdminVPNDashboard />} />
              <Route path="settings" element={<Settings />} />
              <Route path="my-notifications" element={<MyNotifications />} />
            </Routes>
          </AdminLayout>
        </ProtectedRoute>
      } />

      {/* Public Pages */}
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<AboutUs />} />
      <Route path="/faq" element={<FAQ />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/explore" element={<ExploreHome />} />
      <Route path="/explore/researcher" element={<ResearcherInfo />} />
      <Route path="/explore/organization" element={<OrganizationInfo />} />
      <Route path="/intelligence" element={<ThreatIntelligence />} />
      <Route path="/researchers/:id" element={<ResearcherProfile />} />
      <Route path="/demo" element={<CypherAIDemo />} />

      {/* Fallback routing */}
      <Route path="/*" element={<ProtectedRoute />} />
    </Routes>
  );
}

function ThemeApplier() {
  const { theme } = useThemeStore();
  const token = useAuthStore((s) => s.token);
  const location = useLocation();

  useEffect(() => {
    const root = document.documentElement;

    const apply = (prefersDark) => {
      // Light mode should only be active for logged-in users inside dashboard folders
      const isAuthOrPublicPath = [
        '/login', '/register', '/mfa', '/forgot-password', 
        '/reset-password', '/verify-email', '/'
      ].some(path => location.pathname === path || location.pathname.startsWith(path + '/'));

      const isDashboardPath = [
        '/researcher', '/org', '/triage', '/admin', '/programs'
      ].some(path => location.pathname.startsWith(path));

      const allowLightMode = token && isDashboardPath && !isAuthOrPublicPath;

      if (!allowLightMode) {
        root.classList.remove('light');
        return;
      }

      if (theme === 'system') {
        root.classList.toggle('light', !prefersDark);
      } else {
        root.classList.toggle('light', theme === 'light');
      }
    };

    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches);
      const handler = (e) => apply(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    } else {
      apply(theme === 'dark');
    }
  }, [theme, token, location.pathname]);

  return null;
}

function LanguageApplier() {
  const { language } = useLanguageStore();
  const { i18n } = useTranslation();

  useEffect(() => {
    const root = document.documentElement;
    // Sync i18next with the persisted language store
    if (i18n.language !== language) {
      i18n.changeLanguage(language);
    }
    // Set HTML dir and lang attributes for RTL support
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    root.lang = language;
  }, [language, i18n]);

  return null;
}

function SessionManager() {
  const { token, clearAuth } = useAuthStore();
  const navigate = useNavigate();

  // Heartbeat — keeps online status alive and detects when this session was kicked out
  useEffect(() => {
    if (!token) return;
    const heartbeat = async () => {
      try {
        const res = await fetch(`${apiBaseUrl}/auth/heartbeat`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          const data = await res.json().catch(() => ({}));
          if (data?.detail === 'Session expired') {
            clearAuth();
            navigate('/login');
          }
        }
      } catch {
        return;
      }
    };
    const id = setInterval(heartbeat, 25000);
    return () => clearInterval(id);
  }, [token, clearAuth, navigate]);

  // Cross-tab sync: when another tab explicitly logs out, log out this tab too
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data?.type === 'LOGOUT') {
        clearAuth();
        navigate('/login');
      }
    };
    authChannel.addEventListener('message', handleMessage);
    return () => authChannel.removeEventListener('message', handleMessage);
  }, [clearAuth, navigate]);

  return null;
}

function App() {
  const { token, user } = useAuthStore();
  const location = useLocation();
  const [isLaunchingChat, setIsLaunchingChat] = useState(false);

  const isOnboardingRoute = location.pathname.startsWith('/researcher/onboarding') ||
    location.pathname.startsWith('/org/onboarding');

  // Only show the Spline viewer for Researcher or Organization members when logged in.
  const showSpline = token && user && !isOnboardingRoute && (user.user_type === 'RESEARCHER' || user.user_type === 'ORG_MEMBER');
  const chatUrl = '/support.html';

  const getReportIdFromRoute = () => {
    const match = location.pathname.match(/^\/(researcher|org|triage|admin)\/reports\/(edit\/)?([^/]+)$/);
    return match?.[3] || null;
  };

  const getBugIdFromRoute = () => {
    const params = new URLSearchParams(location.search);
    return params.get('bug_id') || params.get('bugId') || null;
  };

  const buildChatbotPayload = async () => {
    let currentUser = user;

    if (!currentUser?.user_id) {
      const userRes = await usersApi.getMe();
      currentUser = userRes.data;
    }

    let organizationId = null;
    if (currentUser?.user_type === 'ORG_MEMBER') {
      try {
        const orgRes = await orgsApi.getMy();
        organizationId = orgRes.data?.organization_id || null;
      } catch {
        organizationId = null;
      }
    }

    let walletId = null;
    try {
      const walletRes = await walletApi.get();
      walletId = walletRes.data?.wallet_id || null;
    } catch {
      walletId = null;
    }

    return {
      user_id: currentUser?.user_id || null,
      researcher_id: currentUser?.researcher?.researcher_id || null,
      organization_id: organizationId,
      wallet_id: walletId,
      report_id: getReportIdFromRoute(),
      bug_id: getBugIdFromRoute(),
      user_type: currentUser?.user_type || null,
      source_route: `${location.pathname}${location.search}`,
      clicked_at: new Date().toISOString(),
    };
  };

  const handleAssistantClick = async () => {
    if (isLaunchingChat) return;

    setIsLaunchingChat(true);
    const pendingChatWindow = window.open('about:blank', '_blank');

    if (pendingChatWindow && !pendingChatWindow.closed) {
      pendingChatWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Connecting to Cypher AI</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#0f1011;color:#f7f8f8;font-family:Inter,system-ui,sans-serif}.card{width:min(100%,560px);background:rgba(15,16,17,.96);border:1px solid rgba(255,255,255,.08);border-radius:28px;padding:32px;box-shadow:0 24px 80px rgba(0,0,0,.38)}.kicker{margin:0 0 10px;color:#a8aff8;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase}.row{display:flex;align-items:center;gap:18px}.spinner{width:42px;height:42px;border-radius:999px;border:3px solid rgba(255,255,255,.08);border-top-color:#7170ff;animation:spin .9s linear infinite}.title{margin:0;color:#f7f8f8;font-family:'Space Grotesk',Inter,system-ui,sans-serif;font-size:clamp(1.5rem,2.4vw,2rem)}.text{margin:10px 0 0;color:#8a8f98;font-size:.95rem;line-height:1.7}@keyframes spin{to{transform:rotate(360deg)}}</style></head><body><div class="card"><p class="kicker">Cypher Support</p><div class="row"><div class="spinner" aria-hidden="true"></div><div><h1 class="title">Connecting to Cypher AI</h1><p class="text">Preparing your secure support session.</p></div></div></div></body></html>`);
      pendingChatWindow.document.close();
    }

    const withTimeout = (promise, ms) =>
      Promise.race([
        promise,
        new Promise((_, reject) => {
          window.setTimeout(() => reject(new Error('Cypher AI launch timed out')), ms);
        }),
      ]);

    try {
      const payload = await withTimeout(buildChatbotPayload(), 10000);
      const response = await withTimeout(chatbotApi.createSessionContext(payload), 10000);

      const chatSessionId = response?.data?.data?.chat_session_id;

      if (!response?.data?.success || !chatSessionId) {
        throw new Error('Chatbot context request failed');
      }

      const sessionChatUrl = `${chatUrl}?chat_session_id=${encodeURIComponent(chatSessionId)}`;

      if (pendingChatWindow && !pendingChatWindow.closed) {
        pendingChatWindow.location.replace(sessionChatUrl);
      } else {
        window.location.href = sessionChatUrl;
      }
    } catch (error) {
      if (pendingChatWindow && !pendingChatWindow.closed) {
        pendingChatWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Cypher AI Unavailable</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#0f1011;color:#f7f8f8;font-family:Inter,system-ui,sans-serif}.card{width:min(100%,560px);background:rgba(15,16,17,.96);border:1px solid rgba(255,255,255,.08);border-radius:28px;padding:32px;box-shadow:0 24px 80px rgba(0,0,0,.38)}.kicker{margin:0 0 10px;color:#a8aff8;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase}.title{margin:0;color:#f7f8f8;font-family:'Space Grotesk',Inter,system-ui,sans-serif;font-size:clamp(1.5rem,2.4vw,2rem)}.text{margin:14px 0 0;color:#8a8f98;font-size:.95rem;line-height:1.7}.link{display:inline-flex;margin-top:24px;padding:12px 18px;border-radius:16px;background:linear-gradient(135deg,#5e6ad2,#7170ff);color:#fff;text-decoration:none;font-weight:600}</style></head><body><div class="card"><p class="kicker">Cypher Support</p><h1 class="title">Cypher AI could not open</h1><p class="text">Please close this tab and try again from inside your dashboard. If the issue continues, refresh the page and retry.</p><a class="link" href="/">Return Home</a></div></body></html>`);
        pendingChatWindow.document.close();
      }
      toast.error(error?.userMessage || 'Failed to launch Cypher AI chat');
      setIsLaunchingChat(false);
      return;
    }

    setTimeout(() => {
      setIsLaunchingChat(false);
    }, 500);
  };

  // Hide the "Built with Spline" watermark inside the shadow DOM
  useEffect(() => {
    if (!showSpline) return;
    const hideWatermark = () => {
      const viewer = document.querySelector('spline-viewer');
      if (!viewer?.shadowRoot) return;
      const selectors = ['#logo', '.logo', 'a[href*="spline.design"]', '.watermark'];
      selectors.forEach((sel) => {
        const el = viewer.shadowRoot.querySelector(sel);
        if (el) el.style.display = 'none';
      });
    };
    hideWatermark();
    const t1 = setTimeout(hideWatermark, 1000);
    const t2 = setTimeout(hideWatermark, 3000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [showSpline]);

  return (
    <ErrorBoundary>
      <AnimationProvider>
        <ThemeApplier />
        <LanguageApplier />
        <PageLoader />
        <SessionManager />
        <InitialRouter />
        <GlobalNavDock />
        {showSpline && (
          <button
            type="button"
            onClick={handleAssistantClick}
            disabled={isLaunchingChat}
            className="hidden w-[450px] h-56 lg:flex lg:fixed lg:-left-[109px] lg:-bottom-12 items-end justify-start bg-transparent border-0 p-0 disabled:opacity-80"
            style={{ zIndex: 100000 }}
            title="Open Cypher AI chat"
            aria-label="Open Cypher AI chat"
          >
            <div className="pointer-events-none w-full h-full">
              <spline-viewer url="https://prod.spline.design/a2wHZ9K16tepqZFG/scene.splinecode" class="pointer-events-none"></spline-viewer>
            </div>
          </button>
        )}
        <ToastContainer
          theme="dark"
          position="bottom-right"
          toastStyle={{
            background: '#191a1b',
            border: '1px solid rgba(255,255,255,0.08)',
            color: '#d0d6e0',
            borderRadius: '8px',
            fontSize: '14px',
          }}
        />
      </AnimationProvider>
    </ErrorBoundary>
  );
}

export default App;
