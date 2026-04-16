import { useNavigate } from 'react-router-dom';
import { Home, LayoutDashboard, Settings, LogOut, LogIn, Bell } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { notificationsApi } from '../api';
import Dock from './Dock';

export default function GlobalNavDock() {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();

  // Fetch notifications globally here to power the badge
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list(1), // Just need unread count efficiently
    refetchInterval: 30000,
    enabled: !!user,
  });
  
  const unreadCount = data?.data?.unread_count || 0;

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

  const getNotificationsRoute = () => {
    if (!user) return '/';
    switch (user.user_type) {
      case 'RESEARCHER': return '/researcher/notifications';
      case 'ORG_MEMBER': return '/org/notifications';
      case 'STAFF': return '/triage/notifications';
      case 'ADMIN': return '/admin/my-notifications';
      default: return '/';
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  // Badge wrapper component for cleaner mapping
  const NotificationIcon = () => (
    <div className="relative">
      <Bell size={22} />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 h-2.5 w-2.5 bg-red-500 rounded-full ring-2 ring-[#191a1b]"></span>
      )}
    </div>
  );

  const loggedInItems = [
    { icon: <Home size={22} />, label: 'Home', onClick: () => navigate('/') },
    { icon: <LayoutDashboard size={22} />, label: 'Dashboard', onClick: () => navigate(getDashboardRoute()) },
    { icon: <NotificationIcon />, label: 'Notifications', onClick: () => navigate(getNotificationsRoute()) },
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
