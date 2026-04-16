import { useNavigate } from 'react-router-dom';
import { Home, LayoutDashboard, Settings, LogOut, LogIn } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import Dock from './Dock';

export default function GlobalNavDock() {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();

  const getDashboardRoute = () => {
    if (!user) return '/';
    switch (user.user_type) {
      case 'RESEARCHER': return '/researcher/dashboard';
      case 'ORG_MEMBER': return '/org/dashboard';
      case 'STAFF': return '/triage/queue';
      case 'ADMIN': return '/admin/dashboard';
      default: return '/';
    }
  };

  const getSettingsRoute = () => {
    if (!user) return '/';
    switch (user.user_type) {
      case 'RESEARCHER': return '/researcher/settings';
      case 'ORG_MEMBER': return '/org/settings';
      case 'STAFF': return '/triage/settings';
      case 'ADMIN': return '/admin/settings';
      default: return '/';
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const loggedInItems = [
    { icon: <Home size={22} />, label: 'Home', onClick: () => navigate('/') },
    { icon: <LayoutDashboard size={22} />, label: 'Dashboard', onClick: () => navigate(getDashboardRoute()) },
    { icon: <Settings size={22} />, label: 'Settings', onClick: () => navigate(getSettingsRoute()) },
    { icon: <LogOut size={22} />, label: 'Logout', onClick: handleLogout },
  ];

  const loggedOutItems = [
    { icon: <Home size={22} />, label: 'Home', onClick: () => navigate('/') },
    { icon: <LogIn size={22} />, label: 'Sign In', onClick: () => navigate('/login') },
  ];

  const items = user ? loggedInItems : loggedOutItems;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] pointer-events-none">
      <div className="pointer-events-auto">
        <Dock 
          items={items}
          panelHeight={64}
          baseItemSize={44}
          magnification={65}
          distance={150}
        />
      </div>
    </div>
  );
}
