import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { PageTransition } from '../components/animation';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { authApi } from '../api';
import { authChannel } from '../utils/authChannel';
import { ErrorBoundary } from '../components/ErrorBoundary';
import {
    LayoutDashboard, FileText, Wallet, Send, ChevronLeft, ChevronRight, CreditCard,
    LogOut, User, Shield, Bell, Settings, Users, FolderOpen, ShieldCheck, Wifi, BarChart2,
    Building2, DollarSign, ScrollText, AlertCircle, LifeBuoy, Search, Menu, X, Sun, Moon,
    UsersRound, TrendingUp, BrainCircuit, Home, Trophy, ScanFace, Archive
} from 'lucide-react';
import { useThemeStore } from '../store/themeStore';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '../api';
import { useState, useRef } from 'react';
import GradientText from '../components/animation/GradientText';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/LanguageSwitcher';

/* ─── Sliding Nav ──────────────────────────────────────────── */
function SlideNav({ links, collapsed, onLinkClick }) {
    const refs = useRef({});
    const location = useLocation();
    const [hoverTo, setHoverTo] = useState(null);

    const getPos = (to) => {
        const el = refs.current[to];
        if (!el) return null;
        return { top: el.offsetTop, height: el.offsetHeight, width: el.offsetWidth };
    };

    const activeTo = links.find(l => location.pathname.startsWith(l.to))?.to;
    const pillTo = hoverTo || activeTo;
    const pillPos = pillTo ? getPos(pillTo) : null;

    return (
        <nav
            className="dash-nav relative"
            onMouseLeave={() => setHoverTo(null)}
        >
            {/* Single pill — same element for both hover and active */}
            {pillPos && (
                <motion.div
                    className={`absolute rounded-xl bg-indigo-500/20 border border-indigo-500/30 pointer-events-none z-0 ${
                        collapsed ? 'left-1 right-1' : 'left-2 right-2'
                    }`}
                    animate={{ top: pillPos.top, height: pillPos.height, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
            )}

            {links.map((link) => (
                <NavLink
                    key={link.to}
                    to={link.to}
                    ref={el => { refs.current[link.to] = el; }}
                    title={link.label}
                    onClick={onLinkClick}
                    onMouseEnter={() => setHoverTo(link.to)}
                    className={({ isActive }) =>
                        `relative z-10 flex items-center py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-[0.1em] transition-colors duration-150 ${
                            collapsed
                                ? 'justify-center mx-1 px-0 w-full'
                                : 'gap-3 px-3 mx-2'
                        } ${
                            isActive ? 'text-indigo-400' : 'text-white/75 hover:text-white'
                        }`
                    }
                >
                    {({ isActive }) => (
                        <>
                            <link.icon
                                size={collapsed ? 18 : 16}
                                className={`shrink-0 transition-colors duration-150 ${
                                    isActive ? 'text-indigo-400' : 'text-white/60'
                                }`}
                            />
                            {!collapsed && (
                                <span className="truncate">
                                    {link.label}
                                </span>
                            )}
                        </>
                    )}
                </NavLink>
            ))}
        </nav>
    );
}

/* ─── Sidebar ──────────────────────────────────────────────── */
function Sidebar({ links }) {
    const { sidebarOpen, toggleSidebar, mobileSidebarOpen, toggleMobileSidebar } = useUIStore();
    const collapsed = !sidebarOpen;

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className={`dash-sidebar hidden lg:flex ${collapsed ? 'dash-sidebar--collapsed' : ''}`}>
                <div className="dash-sidebar-header">
                    <div className="dash-brand">
                        <div className="dash-brand-icon" style={{ background: 'transparent', boxShadow: 'none' }}>
                            <img src="/cypher-logo.png" alt="Cypher Logo" className="w-full h-full object-contain drop-shadow-md" />
                        </div>
                        {!collapsed && (
                            <GradientText colors={["#5227FF", "#FF9FFC", "#B497CF"]} animationSpeed={4} className="dash-brand-name">
                                CYPHER
                            </GradientText>
                        )}
                    </div>
                    <button
                        onClick={toggleSidebar}
                        className="dash-collapse-toggle-top"
                        title={collapsed ? 'Expand' : 'Collapse'}
                    >
                        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                    </button>
                </div>

                <SlideNav links={links} collapsed={collapsed} />
            </aside>

            {/* Mobile Drawer Overlay */}
            <div
                className={`fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${mobileSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={toggleMobileSidebar}
            />

            {/* Mobile Sidebar (Drawer) */}
            <aside className={`fixed inset-y-0 left-0 z-[70] w-64 bg-[#0d0e10] border-r border-white/5 lg:hidden transform transition-transform duration-300 ease-in-out ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex flex-col h-full">
                    <div className="dash-sidebar-header">
                        <div className="dash-brand">
                            <div className="dash-brand-icon" style={{ background: 'transparent', boxShadow: 'none' }}>
                                <img src="/cypher-logo.png" alt="Cypher Logo" className="w-full h-full object-contain drop-shadow-md" />
                            </div>
                            <GradientText colors={["#5227FF", "#FF9FFC", "#B497CF"]} animationSpeed={4} className="dash-brand-name">
                                CYPHER
                            </GradientText>
                        </div>
                        <button onClick={toggleMobileSidebar} className="dash-collapse-toggle-top">
                            <X size={16} />
                        </button>
                    </div>
                    <SlideNav links={links} collapsed={false} onLinkClick={toggleMobileSidebar} />
                </div>
            </aside>
        </>
    );
}

/* ─── Top Header ───────────────────────────────────────────── */
function TopHeader({ title }) {
    const { user, clearAuth } = useAuthStore();
    const { theme, setTheme } = useThemeStore();
    const navigate = useNavigate();
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);
    const { t } = useTranslation();

    const toggleTheme = () => {
        setTheme(theme === 'dark' ? 'light' : 'dark');
    };

    const { data } = useQuery({
        queryKey: ['notifications'],
        queryFn: () => notificationsApi.list(1),
        refetchInterval: 30_000,
        enabled: !!user,
    });
    const unreadCount = data?.data?.unread_count || 0;

    const getNotificationsRoute = () => {
        switch (user?.user_type) {
            case 'RESEARCHER': return '/researcher/notifications';
            case 'ORG_MEMBER': return '/org/notifications';
            case 'STAFF': return '/triage/notifications';
            case 'ADMIN': return '/admin/my-notifications';
            default: return '/';
        }
    };

    const getSettingsRoute = () => {
        switch (user?.user_type) {
            case 'RESEARCHER': return '/researcher/settings';
            case 'ORG_MEMBER': return '/org/settings';
            case 'STAFF': return '/triage/settings';
            case 'ADMIN': return '/admin/settings';
            default: return '/';
        }
    };

    const handleLogout = () => {
        clearAuth();
        authChannel.postMessage({ type: 'LOGOUT' });
        navigate('/login');
        authApi.logout().catch(() => {});
    };

    // Build breadcrumb from pathname
    const segments = location.pathname.split('/').filter(Boolean);
    const breadcrumb = segments
        .map(s => s.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()))
        .join(' / ');

    return (
        <header className="dash-header">
            <div className="dash-header-left">
                <button 
                    onClick={() => useUIStore.getState().toggleMobileSidebar()} 
                    className="dash-header-btn lg:hidden mr-2"
                >
                    <Menu size={18} />
                </button>
                <span className="dash-breadcrumb hidden sm:inline-block">{breadcrumb}</span>
            </div>
            <div className="dash-header-right">
                <button
                    className="dash-header-btn"
                    onClick={() => navigate('/')}
                    aria-label="Home"
                    title="Home"
                >
                    <Home size={16} />
                </button>
                <button
                    className="dash-header-btn relative"
                    onClick={() => navigate(getNotificationsRoute())}
                    aria-label="Notifications"
                >
                    <Bell size={16} />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] flex items-center justify-center bg-indigo-600 text-[8px] font-black text-white rounded-full border border-[#0d0e10] shadow-[0_0_10px_rgba(79,70,229,0.5)] scale-110">
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                </button>

                {/* Language Switcher — standalone in header */}
                <LanguageSwitcher />

                <button 
                    onClick={() => navigate(getSettingsRoute())}
                    className="flex items-center gap-2 hover:bg-white/5 p-1.5 rounded-xl transition-all group"
                >
                    <div className="dash-avatar group-hover:border-indigo-500/50" title={user?.email}>
                        <User size={14} />
                    </div>
                    <span className="text-xs font-black uppercase tracking-widest text-gray-400 group-hover:text-white hidden transition-colors sm:block truncate max-w-[120px]">
                        {user?.full_name || user?.email?.split('@')[0] || 'User'}
                    </span>
                </button>

                {/* Burger menu */}
                <div className="relative">
                    <button
                        className="dash-header-btn"
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-label="Menu"
                    >
                        {menuOpen ? <X size={16} /> : <Menu size={16} />}
                    </button>

                    {/* Dropdown */}
                    {menuOpen && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                            <div
                                className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 rounded-xl"
                                style={{
                                    background: 'rgba(15,15,18,0.95)',
                                    backdropFilter: 'blur(20px)',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                                }}
                            >
                                <button
                                    onClick={() => { navigate(getSettingsRoute()); setMenuOpen(false); }}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors rounded-t-xl"
                                >
                                    <Settings size={14} className="text-gray-500" /> {t('header.settings')}
                                </button>
                                <button
                                    onClick={() => { toggleTheme(); setMenuOpen(false); }}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
                                >
                                    {theme === 'dark' ? <Sun size={14} className="text-gray-500" /> : <Moon size={14} className="text-gray-500" />}
                                    {theme === 'dark' ? t('header.lightMode') : t('header.darkMode')}
                                </button>
                                <div className="border-t border-white/5 mx-2" />
                                <button
                                    onClick={() => { handleLogout(); setMenuOpen(false); }}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/5 transition-colors rounded-b-xl"
                                >
                                    <LogOut size={14} /> {t('header.logout')}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}

/* ─── Main Layout ──────────────────────────────────────────── */
function MainLayout({ sidebar, children, title }) {
    const location = useLocation();
    return (
        <div className="dash-root">
            {sidebar}
            <div className="dash-content-wrapper">
                <TopHeader title={title} />
                <main className="dash-main">
                    <PageTransition transitionKey={location.pathname} className="dash-page">
                        <ErrorBoundary key={location.pathname}>
                            {children}
                        </ErrorBoundary>
                    </PageTransition>
                </main>
            </div>
        </div>
    );
}

/* ─── Role Layouts ─────────────────────────────────────────── */
export function ResearcherLayout({ children }) {
    const { t } = useTranslation();
    const links = [
        { to: '/researcher/dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard') },
        { to: '/programs', icon: Shield, label: t('sidebar.programs') },
        { to: '/researcher/applications', icon: Send, label: t('sidebar.applications') },
        { to: '/researcher/reports', icon: FileText, label: t('sidebar.reports') },
        { to: '/researcher/wallet', icon: Wallet, label: t('sidebar.wallet') },
        { to: '/researcher/vpn', icon: Wifi, label: t('sidebar.vpn') },
        { to: '/researcher/leaderboard', icon: Trophy, label: t('sidebar.leaderboard') },
    ];
    return (
        <MainLayout sidebar={<Sidebar links={links} title="Researcher" />} title="Researcher">
            {children}
        </MainLayout>
    );
}

export function OrgLayout({ children }) {
    const { t } = useTranslation();
    const links = [
        { to: '/org/dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard') },
        { to: '/org/programs', icon: Shield, label: t('sidebar.programs') },
        { to: '/org/applications', icon: Send, label: t('sidebar.applications') },
        { to: '/org/reports', icon: FileText, label: t('sidebar.reports') },
        { to: '/org/team', icon: Users, label: t('sidebar.team') },
        { to: '/org/documents', icon: FolderOpen, label: t('sidebar.documents') },
        { to: '/org/profile', icon: Building2, label: t('sidebar.profile') },
        { to: '/org/wallet', icon: Wallet, label: t('sidebar.wallet') },
        { to: '/org/payments', icon: CreditCard, label: t('sidebar.payments') },
    ];
    return (
        <MainLayout sidebar={<Sidebar links={links} title="Organization" />} title="Organization">
            {children}
        </MainLayout>
    );
}

export function TriageLayout({ children }) {
    const { user } = useAuthStore();
    const { t } = useTranslation();
    const isLeaderOrAdmin = user?.user_type === 'ADMIN' || user?.staff?.role === 'LEADER';

    const links = [
        { to: '/triage/dashboard',     icon: LayoutDashboard, label: t('sidebar.dashboard') },
        { to: '/triage/queue',         icon: Search,          label: t('sidebar.queue') },
        ...(isLeaderOrAdmin ? [
            { to: '/triage/finished', icon: Archive, label: 'Finished Reports' },
            { to: '/triage/leader',        icon: Trophy,          label: 'Leader Console' }
        ] : []),
        { to: '/triage/team',          icon: UsersRound,      label: t('sidebar.teamLoad') },
        { to: '/triage/performance',   icon: TrendingUp,      label: t('sidebar.myPerformance') },
        { to: '/triage/notifications', icon: Bell,            label: t('sidebar.notifications') },
    ];
    return (
        <MainLayout sidebar={<Sidebar links={links} title="Triage" />} title="Triage">
            {children}
        </MainLayout>
    );
}

export function AdminLayout({ children }) {
    const { user } = useAuthStore();
    const { t } = useTranslation();
    const isSuperAdmin = user?.admin_level === 'SUPER_ADMIN';

    const links = [
        { to: '/admin/dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard') },
        { to: '/admin/command-center', icon: BarChart2, label: t('sidebar.commandCenter') },
        { to: '/admin/reports', icon: FileText, label: t('sidebar.reports') },
        { to: '/admin/organizations', icon: Building2, label: t('nav.programs') },
        { to: '/admin/finance', icon: DollarSign, label: t('sidebar.finance') },
        { to: '/admin/documents', icon: ShieldCheck, label: t('sidebar.validation') },
        { to: '/admin/users', icon: User, label: t('sidebar.users') },
        { to: '/admin/trigger-teams', icon: UsersRound, label: 'Trigger Teams' },
        { to: '/admin/disputes', icon: AlertCircle, label: t('sidebar.disputes') },
        ...(isSuperAdmin ? [{ to: '/admin/management', icon: Shield, label: t('sidebar.management') }] : []),
        { to: '/admin/notifications', icon: Bell, label: t('sidebar.notifications') },
        { to: '/admin/audit-logs', icon: ScrollText, label: t('sidebar.auditLogs') },
        { to: '/admin/support', icon: LifeBuoy, label: t('sidebar.support') },
        { to: '/admin/vpn', icon: Wifi, label: t('sidebar.vpnSecurity') },
    ];
    return (
        <MainLayout sidebar={<Sidebar links={links} title="Admin" />} title="Admin">
            {children}
        </MainLayout>
    );
}
