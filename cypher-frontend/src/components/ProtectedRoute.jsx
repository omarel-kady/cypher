import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export function ProtectedRoute({ children, allowedRoles }) {
    const { user, token } = useAuthStore();

    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.user_type)) {
        // Redirect to their own dashboard
        const dashboardMap = {
            RESEARCHER: '/researcher/dashboard',
            ORG_MEMBER: '/org/dashboard',
            STAFF: '/triage/queue',
            ADMIN: '/admin/dashboard',
        };
        return <Navigate to={dashboardMap[user.user_type] || '/login'} replace />;
    }

    return children;
}
