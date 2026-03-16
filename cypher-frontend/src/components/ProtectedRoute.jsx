import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export function ProtectedRoute({ children, allowedRoles }) {
    const { user, token } = useAuthStore();

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (!user) {
        return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-500" /></div>;
    }

    const dashboardMap = {
        RESEARCHER: '/researcher/dashboard',
        ORG_MEMBER: '/org/dashboard',
        STAFF: '/triage/queue',
        ADMIN: '/admin/dashboard',
    };

    if (allowedRoles && !allowedRoles.includes(user.user_type)) {
        return <Navigate to={dashboardMap[user.user_type] || '/login'} replace />;
    }

    // If no children are provided (e.g., catch-all route /*), redirect to dashboard
    if (!children) {
        return <Navigate to={dashboardMap[user.user_type] || '/login'} replace />;
    }

    return children;
}
