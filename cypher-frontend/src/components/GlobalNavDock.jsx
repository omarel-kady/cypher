import { useNavigate, useLocation } from 'react-router-dom';
import { Home, LayoutDashboard, Settings, LogOut, Sun, Moon } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { notificationsApi, authApi } from '../api';
import Dock from './Dock';
import { useState, useEffect } from 'react';
import { authChannel } from '../utils/authChannel';

export default function GlobalNavDock() {
  const { user, clearAuth } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  // Fetch notifications (keeps badge in header powered)
  useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list(1),
    refetchInterval: 30000,
    enabled: !!user,
  });

  // Show dock only when scrolled down
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const token = useAuthStore(state => state.token);
  const location = useLocation();
  
  const isDashboardRoute = location.pathname.startsWith('/admin') || 
                           location.pathname.startsWith('/org') || 
                           location.pathname.startsWith('/researcher') || 
                           location.pathname.startsWith('/triage');

  // Only show for logged-in users who have a token AND are inside a dashboard
  if (!user || !token || !isDashboardRoute) return null;

  const getDashboardRoute = () => {
    switch (user.user_type) {
      case 'RESEARCHER': return '/researcher/dashboard';
      case 'ORG_MEMBER': return '/org/dashboard';
      case 'STAFF': return '/triage/queue';
      case 'ADMIN': return '/admin/dashboard';
      default: return '/';
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const handleLogout = async () => {
    try { await authApi.logout(); } catch (_) {}
    clearAuth();
    authChannel.postMessage({ type: 'LOGOUT' });
    navigate('/login');
  };

  const items = [
    { icon: <Home size={16} />, label: 'Home', onClick: () => navigate('/') },
    { icon: <LayoutDashboard size={16} />, label: 'Dashboard', onClick: () => navigate(getDashboardRoute()) },
    { icon: <LogOut size={16} />, label: 'Logout', onClick: handleLogout },
  ];

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[100] pointer-events-none flex justify-center transition-all duration-300"
      style={{
        opacity: scrolled ? 1 : 0,
        transform: scrolled ? 'translateY(0)' : 'translateY(-20px)',
      }}
    >
      <div className="pointer-events-auto mt-1.5">
        <Dock 
          items={items}
          panelHeight={36}
          baseItemSize={28}
          magnification={40}
          distance={110}
        />
      </div>
    </div>
  );
}
