import { Link, useLocation } from 'react-router-dom';
import { Shield, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../store/authStore';

export default function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { token, user } = useAuthStore();
  const location = useLocation();

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About Us' },
    { to: '/faq', label: 'FAQ' },
  ];

  const dashboardPath =
    user?.user_type === 'RESEARCHER' ? '/researcher/dashboard'
    : user?.user_type === 'ORG_MEMBER' ? '/org/dashboard'
    : user?.user_type === 'ADMIN' ? '/admin/dashboard'
    : '/login';

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#0a0e1a', color: '#f9fafb' }}>
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-gray-800" style={{ backgroundColor: 'rgba(10,14,26,0.95)', backdropFilter: 'blur(12px)' }}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center group-hover:bg-indigo-500 transition-colors">
              <Shield size={18} className="text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">Cypher</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  location.pathname === to
                    ? 'text-indigo-400 bg-indigo-900/40'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                {label}
              </Link>
            ))}
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            {token ? (
              <Link to={dashboardPath} className="btn-primary text-sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm">Sign In</Link>
                <Link to="/register" className="btn-primary text-sm">Get Started</Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-all"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-gray-800 px-6 py-4 space-y-1" style={{ backgroundColor: '#0a0e1a' }}>
            {navLinks.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={`block px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  location.pathname === to
                    ? 'text-indigo-400 bg-indigo-900/40'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                {label}
              </Link>
            ))}
            <div className="pt-3 flex flex-col gap-2">
              {token ? (
                <Link to={dashboardPath} className="btn-primary text-sm text-center">Go to Dashboard</Link>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary text-sm text-center">Sign In</Link>
                  <Link to="/register" className="btn-primary text-sm text-center">Get Started</Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Page Content */}
      <div className="pt-16">
        {children}
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-800 mt-20" style={{ backgroundColor: '#0a0e1a' }}>
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                  <Shield size={18} className="text-white" />
                </div>
                <span className="text-lg font-bold text-white">Cypher</span>
              </div>
              <p className="text-gray-500 text-sm leading-relaxed max-w-xs">
                The trusted bug bounty platform connecting elite security researchers with organizations to build a safer digital world.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">Platform</h4>
              <ul className="space-y-2">
                {['Home', 'About Us', 'FAQ', 'Programs'].map(item => (
                  <li key={item}><a href="#" className="text-gray-500 hover:text-gray-300 text-sm transition-colors">{item}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">Legal</h4>
              <ul className="space-y-2">
                <li><Link to="/privacy" className="text-gray-500 hover:text-gray-300 text-sm transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="text-gray-500 hover:text-gray-300 text-sm transition-colors">Terms of Service</Link></li>
                <li><a href="#" className="text-gray-500 hover:text-gray-300 text-sm transition-colors">Responsible Disclosure</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-gray-600 text-sm">&copy; {new Date().getFullYear()} Cypher Security Platform. All rights reserved.</p>
            <p className="text-gray-600 text-xs">Built with security at its core.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
