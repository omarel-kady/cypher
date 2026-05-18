import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useQuery } from '@tanstack/react-query';
import { orgsApi } from '../api';

export function ProtectedRoute({ children, allowedRoles }) {
    const { user, token } = useAuthStore();
    const location = useLocation();

    // Fetch org data if user is ORG_MEMBER to check onboarding status
    const { data: orgData } = useQuery({
        queryKey: ['my-org'],
        queryFn: () => orgsApi.getMy().then(r => r.data),
        enabled: !!user && user.user_type === 'ORG_MEMBER',
        staleTime: 60_000,
        retry: false,
    });

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (!user) {
        return <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-500" /></div>;
    }

    const dashboardMap = {
        RESEARCHER: '/researcher/dashboard',
        ORG_MEMBER: '/org/dashboard',
        STAFF: '/triage/dashboard',
        ADMIN: '/admin/dashboard',
    };

    if (allowedRoles && !allowedRoles.includes(user.user_type)) {
        return <Navigate to={dashboardMap[user.user_type] || '/login'} replace />;
    }

    // Force onboarding for researchers
    if (user.user_type === 'RESEARCHER' && user.researcher && !user.researcher.onboarding_completed) {
        if (!location.pathname.startsWith('/researcher/onboarding') && location.pathname !== '/logout') {
            return <Navigate to="/researcher/onboarding" replace />;
        }
    }

    // Force onboarding for org owners who haven't completed their org profile
    if (user.user_type === 'ORG_MEMBER' && orgData && !orgData.onboarding_completed) {
        if (!location.pathname.startsWith('/org/onboarding') && location.pathname !== '/logout') {
            return <Navigate to="/org/onboarding" replace />;
        }
    }

    // If no children are provided (e.g., catch-all route /*), redirect to dashboard
    if (!children) {
        return <Navigate to={dashboardMap[user.user_type] || '/login'} replace />;
    }

    return children;
}
