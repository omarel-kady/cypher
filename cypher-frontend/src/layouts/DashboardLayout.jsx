import { NavLink, useNavigate } from 'react-router-dom';
import { NotificationBell } from '../components/NotificationBell';
import { useAuthStore } from '../store/authStore';
import { useUIStore } from '../store/uiStore';
import { authApi } from '../api';
import {
    LayoutDashboard, FileText, Wallet, Send, ChevronLeft, ChevronRight, CreditCard,
    LogOut, User, Shield, Bell, Settings, Users, FolderOpen, ShieldCheck, Wifi, BarChart2,
    Building2, DollarSign, ScrollText, AlertCircle, LifeBuoy
} from 'lucide-react';

function SidebarLink({ to, icon: Icon, label }) {
    return (
        <NavLink
            to={to}
            className={({ isActive }) => isActive ? 'nav-link-active' : 'nav-link'}
        >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
        </NavLink>
    );
}

function Sidebar({ links, title, settingsPath }) {
    const { sidebarOpen, toggleSidebar } = useUIStore();
    const { user, clearAuth } = useAuthStore();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try { await authApi.logout(); } catch (_) { }
        clearAuth();
        navigate('/login');
    };

    return (
        <aside
            className={`relative flex flex-col transition-all duration-300 ${sidebarOpen ? 'w-56' : 'w-14'} min-h-screen`}
            style={{ backgroundColor: 'var(--panel)', borderRight: '1px solid var(--border-subtle)' }}
        >
            {/* Logo */}
            <div className="flex items-center gap-2 px-3 py-4" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="h-7 w-7 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
                    <Shield className="h-4 w-4 text-white" />
                </div>
                {sidebarOpen && <span className="font-[510] text-sm tracking-tight" style={{ color: 'var(--text)' }}>CYPHER</span>}
            </div>

            {/* Nav */}
            <nav className="flex-1 px-2 py-3 space-y-1 overflow-hidden">
                {links.map((link) => (
                    <SidebarLink key={link.to} to={link.to} icon={link.icon} label={sidebarOpen ? link.label : ''} />
                ))}
            </nav>

            {/* User footer */}
            <div className="px-2 py-3 space-y-1" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <SidebarLink to={settingsPath} icon={Settings} label={sidebarOpen ? (user?.username || 'Settings') : ''} />
                <button
                    onClick={handleLogout}
                    className={`nav-link w-full text-left ${sidebarOpen ? '' : 'justify-center'}`}
                >
                    <LogOut className="h-4 w-4 shrink-0 text-red-400" />
                    {sidebarOpen && <span className="text-red-400">Logout</span>}
                </button>
            </div>

            {/* Collapse toggle */}
            <button
                onClick={toggleSidebar}
                className="absolute -right-3 top-8 rounded-full p-0.5 transition-colors"
                style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
            >
                {sidebarOpen
                    ? <ChevronLeft className="h-3 w-3 text-gray-400" />
                    : <ChevronRight className="h-3 w-3 text-gray-400" />
                }
            </button>
        </aside>
    );
}

function MainLayout({ sidebar, children }) {
    return (
        <div className="flex min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>
            {sidebar}
            <main className="flex-1 flex flex-col overflow-hidden">
                <div className="h-16 backdrop-blur-md flex items-center justify-end px-6 sticky top-0 z-40 shrink-0" style={{ backgroundColor: 'var(--panel)', borderBottom: '1px solid var(--border-subtle)', opacity: 0.95 }}>
                    <NotificationBell />
                </div>
                <div className="flex-1 overflow-auto">
                    <div className="p-6 max-w-7xl mx-auto animate-fadeIn">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
}

export function ResearcherLayout({ children }) {
    const links = [
        { to: '/researcher/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/programs', icon: Shield, label: 'Programs' },
        { to: '/researcher/applications', icon: Send, label: 'Applications' },
        { to: '/researcher/reports', icon: FileText, label: 'Reports' },
        { to: '/researcher/wallet', icon: Wallet, label: 'Wallet' },
        { to: '/researcher/vpn', icon: Wifi, label: 'VPN Access' },
    ];
    return <MainLayout sidebar={<Sidebar links={links} title="Researcher" settingsPath="/researcher/settings" />}>{children}</MainLayout>;
}

export function OrgLayout({ children }) {
    const links = [
        { to: '/org/dashboard',    icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/org/programs',     icon: Shield,           label: 'Programs' },
        { to: '/org/applications', icon: Send,             label: 'Applications' },
        { to: '/org/reports',      icon: FileText,         label: 'Reports' },
        { to: '/org/team',         icon: Users,            label: 'Team' },
        { to: '/org/documents',    icon: FolderOpen,       label: 'Documents' },
        { to: '/org/wallet',       icon: Wallet,           label: 'Wallet' },
        { to: '/org/payments',     icon: CreditCard,       label: 'Payments' },
    ];
    return <MainLayout sidebar={<Sidebar links={links} title="Organization" settingsPath="/org/settings" />}>{children}</MainLayout>;
}


export function TriageLayout({ children }) {
    const links = [
        { to: '/triage/queue', icon: LayoutDashboard, label: 'Queue' },
    ];
    return <MainLayout sidebar={<Sidebar links={links} title="Triage" settingsPath="/triage/settings" />}>{children}</MainLayout>;
}

export function AdminLayout({ children }) {
    const links = [
        { to: '/admin/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/admin/command-center', icon: BarChart2,        label: 'Command Center' },
        { to: '/admin/reports',        icon: FileText,         label: 'Reports' },
        { to: '/admin/organizations',  icon: Building2,        label: 'Organizations' },
        { to: '/admin/finance',        icon: DollarSign,       label: 'Finance' },
        { to: '/admin/documents',      icon: ShieldCheck,      label: 'Validation' },
        { to: '/admin/users',          icon: User,             label: 'Users' },
        { to: '/admin/disputes',       icon: AlertCircle,      label: 'Disputes' },
        { to: '/admin/management',     icon: Shield,           label: 'Super Admin' },
        { to: '/admin/notifications',  icon: Bell,             label: 'Notifications' },
        { to: '/admin/audit-logs',     icon: ScrollText,       label: 'Audit Logs' },
        { to: '/admin/support',        icon: LifeBuoy,         label: 'Support' },
        { to: '/admin/vpn',            icon: Wifi,             label: 'VPN Security' },
    ];
    return <MainLayout sidebar={<Sidebar links={links} title="Admin" settingsPath="/admin/settings" />}>{children}</MainLayout>;
}
