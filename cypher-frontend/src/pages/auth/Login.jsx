import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi, usersApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Shield, Loader2, Bug, Building2,
  Eye, EyeOff, ArrowRight, Lock, ChevronRight,
  Settings, TrendingUp, Users, CheckCircle,
  ChevronLeft
} from 'lucide-react';
import { toast } from 'react-toastify';
import { ErrorMsg } from '../../components/common';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import { EncryptButton } from '../../components/animation';

const loginSchema = z.object({
  email:    z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

/* ── Full-page Dual Matrix Rain ──────────────────────────────────────── */
function DualMatrixRain() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let frame;
    let drops    = [];
    let dropCols = [];

    const CHARS   = 'アイウエオカキクケコABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*<>/|\\{}[]01';
    const INDIGO  = [113, 112, 255];
    const EMERALD = [16,  185, 129];

    const init = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      const cols = Math.floor(canvas.width / 14);
      drops    = [];
      dropCols = [];
      for (let i = 0; i < cols; i++) {
        drops.push(Math.random() * -(canvas.height / 14));
        const cx   = i / cols;
        const rand = Math.random();
        if      (cx < 0.4)  dropCols.push(rand > 0.12 ? 0 : 1);
        else if (cx > 0.6)  dropCols.push(rand > 0.12 ? 1 : 0);
        else                dropCols.push(rand > 0.5   ? 0 : 1);
      }
    };
    init();

    const draw = () => {
      ctx.fillStyle = 'rgba(5,5,6,0.038)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = '13px "Courier New",monospace';

      drops.forEach((y, i) => {
        const ch    = CHARS[Math.floor(Math.random() * CHARS.length)];
        const alpha = 0.22 + Math.random() * 0.55;
        const [r, g, b] = dropCols[i] === 0 ? INDIGO : EMERALD;
        ctx.fillStyle = Math.random() > 0.992
          ? 'rgba(255,255,255,0.95)'
          : `rgba(${r},${g},${b},${alpha})`;
        ctx.fillText(ch, i * 14, y * 14);
        if (y * 14 > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.6;
      });

      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    const ro = new ResizeObserver(init);
    ro.observe(canvas);
    return () => { cancelAnimationFrame(frame); ro.disconnect(); };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
}

/* ── Floating Role Card (left side) ─────────────────────────────────── */
function RoleCards() {
  const { t } = useTranslation();
  const roles = [
    { label: t('auth.login.researcher'),  sub: t('auth.login.researcherSub'), icon: Bug,       color: '#7170ff' },
    { label: t('auth.login.organization'), sub: t('auth.login.orgSub'),       icon: Building2, color: '#10b981' },
    { label: t('auth.login.adminStaff'),  sub: t('auth.login.adminSub'),      icon: Settings,  color: '#94a3b8' },
  ];

  return (
    <div className="flex flex-col gap-3 w-[240px]">
      <p
        className="text-xs font-mono font-semibold tracking-widest mb-1 text-center"
        style={{ color: 'rgba(255,255,255,0.22)', letterSpacing: '0.12em' }}
      >
        {t('auth.login.allRoles')}
      </p>
      {roles.map(({ label, sub, icon: Icon, color }) => (
        <div
          key={label}
          className="flex items-center gap-3 rounded-2xl px-4 py-3"
          style={{
            background:  `${color}0e`,
            border:      `1px solid ${color}28`,
            backdropFilter: 'blur(12px)',
          }}
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: `${color}1c`, border: `1px solid ${color}40` }}
          >
            <Icon size={16} style={{ color }} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white leading-none">{label}</p>
            <p className="text-xs mt-0.5 leading-tight truncate" style={{ color: 'rgba(255,255,255,0.38)' }}>{sub}</p>
          </div>
          <div className="ml-auto w-2 h-2 rounded-full flex-shrink-0" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
        </div>
      ))}
    </div>
  );
}

/* ── Floating Stats (right side) ────────────────────────────────────── */
function StatCards() {
  const { t } = useTranslation();
  const stats = [
    { value: '2,400+',  label: t('auth.login.researchers'),  icon: Users,        color: '#7170ff' },
    { value: '380+',    label: t('auth.login.orgSecured'),   icon: Building2,    color: '#10b981' },
    { value: '98.7%',   label: t('auth.login.resolvedRate'), icon: CheckCircle,  color: '#34d399' },
    { value: '210M+ EGP', label: t('auth.login.paidOut'),    icon: TrendingUp,   color: '#fbbf24' },
  ];

  return (
    <div className="flex flex-col gap-3 w-52">
      <p
        className="text-xs font-mono font-semibold tracking-widest mb-1 text-center"
        style={{ color: 'rgba(255,255,255,0.22)', letterSpacing: '0.12em' }}
      >
        {t('auth.login.platformStats')}
      </p>
      {stats.map(({ value, label, icon: Icon, color }) => (
        <div
          key={label}
          className="flex items-center gap-3 rounded-2xl px-4 py-3"
          style={{
            background:  'rgba(255,255,255,0.04)',
            border:      '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: `${color}18`, border: `1px solid ${color}35` }}
          >
            <Icon size={15} style={{ color }} />
          </div>
          <div>
            <p className="text-sm font-bold text-white leading-none">{value}</p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.38)' }}>{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Main Component ──────────────────────────────────────────────────── */
export default function Login() {
  const [isLoading,    setIsLoading]    = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const setToken = useAuthStore((s) => s.setToken);
  const setUser  = useAuthStore((s) => s.setUser);
  const { t } = useTranslation();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  // Redirect if already logged in
  useEffect(() => {
    const user = useAuthStore.getState().user;
    const token = useAuthStore.getState().token;
    if (token && user) {
      navigate(dashboardMap[user.user_type] || '/');
    }
  }, [navigate]);

  const dashboardMap = {
    RESEARCHER: '/researcher/dashboard',
    ORG_MEMBER: '/org/dashboard',
    STAFF:      '/triage/dashboard',
    ADMIN:      '/admin/dashboard',
  };

  const onSubmit = async (data) => {
    try {
      setIsLoading(true);
      const res = await authApi.login(data);
      if (res.data.mfa_required) {
        navigate('/mfa', {
          state: {
            sessionToken: res.data.session_token,
            mfaMethod:    res.data.mfa_method || 'TOTP',
            phoneNumber:  res.data.phone_number || null,
          },
        });
      } else {
        setToken(res.data.access_token);
        const userRes = await usersApi.getMe();
        setUser(userRes.data);
        navigate(dashboardMap[userRes.data.user_type] || '/');
      }
    } catch (err) {
      toast.error(err.userMessage || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', background: '#050506' }}>

      {/* ── Full-page background ── */}
      <DualMatrixRain />

      {/* Radial vignette */}
      <div
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background:
            'radial-gradient(ellipse 70% 75% at 50% 50%, rgba(5,5,6,0.18) 0%, rgba(5,5,6,0.62) 60%, rgba(5,5,6,0.92) 100%)',
        }}
      />

      {/* Subtle centre vertical divider */}
      <div
        style={{
          position: 'absolute', top: 0, bottom: 0, left: '50%',
          width: 1, pointerEvents: 'none',
          background:
            'linear-gradient(to bottom, transparent 5%, rgba(255,255,255,0.04) 30%, rgba(255,255,255,0.04) 70%, transparent 95%)',
        }}
      />

      {/* ── Content layer ── */}
      <div
        style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
        }}
      >
        {/* Top logo + language switcher bar */}
        <header
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 10, padding: '28px 0 0',
            position: 'relative',
          }}
        >
          <div
            style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, #5e6ad2, #059669)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 24px rgba(113,112,255,0.45)',
            }}
          >
            <Shield size={18} color="#fff" />
          </div>
          <span style={{ fontSize: 20, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>Cypher</span>
          <span
            style={{
              fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.3)',
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 6, padding: '2px 8px', letterSpacing: '0.08em', textTransform: 'uppercase',
            }}
          >
            {t('auth.login.securityPlatform')}
          </span>
          {/* Language switcher — top right */}
          <div style={{ position: 'absolute', right: 24, top: 0 }}>
            <LanguageSwitcher />
          </div>

          {/* Back to home */}
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all duration-200"
            style={{
              position: 'absolute', left: 24, top: 28,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              textDecoration: 'none',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(113,112,255,0.15)';
              e.currentTarget.style.borderColor = 'rgba(113,112,255,0.40)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
            }}
          >
            <ChevronLeft size={13} style={{ color: 'rgba(255,255,255,0.4)' }} />
            <span className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.4)' }}>Home</span>
          </Link>
        </header>

        {/* Main content row */}
        <main className="flex-1 flex items-center justify-center gap-6 xl:gap-14 px-4 sm:px-10 pb-10 overflow-y-auto">
          <div className="hidden xl:flex" style={{ alignItems: 'center' }}>
            <RoleCards />
          </div>

          {/* Centre: floating login card */}
          <div className="w-full max-w-[420px] rounded-[32px] bg-[#0a0b0d]/80 backdrop-blur-3xl border border-white/10 shadow-2xl p-6 sm:p-10 flex-shrink-0 relative z-20 overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[80px] pointer-events-none" />
            {/* Card header */}
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontSize: 26, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em', marginBottom: 6 }}>
                {t('auth.login.title')}
              </h1>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.38)', lineHeight: 1.5 }}>
                {t('auth.login.noAccount')}{' '}
                <Link
                  to="/register"
                  style={{ color: '#828fff', fontWeight: 600 }}
                  onMouseEnter={(e) => (e.target.style.color = '#a8aff8')}
                  onMouseLeave={(e) => (e.target.style.color = '#828fff')}
                >
                  {t('auth.login.createFree')}
                </Link>
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Email */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.65)', marginBottom: 6 }}>
                  {t('auth.login.emailLabel')}
                </label>
                <input
                  {...register('email')}
                  type="email"
                  className={`input w-full ${errors.email ? 'border-red-500/50' : ''}`}
                  placeholder="you@example.com"
                  style={{ height: 44 }}
                />
                <ErrorMsg message={errors.email?.message} />
              </div>

              {/* Password */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.65)', marginBottom: 6 }}>
                  {t('auth.login.passwordLabel')}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    {...register('password')}
                    type={showPassword ? 'text' : 'password'}
                    className={`input w-full pr-11 ${errors.password ? 'border-red-500/50' : ''}`}
                    placeholder="••••••••"
                    style={{ height: 44 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                      color: 'rgba(255,255,255,0.32)', background: 'none', border: 'none', cursor: 'pointer',
                      display: 'flex', alignItems: 'center',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.7)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.32)')}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <ErrorMsg message={errors.password?.message} />
              </div>

              {/* Forgot password card row */}
              <Link to="/forgot-password" style={{ textDecoration: 'none' }}>
                <div
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    borderRadius: 14, padding: '10px 14px',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    transition: 'background 0.2s, border-color 0.2s',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background   = 'rgba(113,112,255,0.07)';
                    e.currentTarget.style.borderColor  = 'rgba(113,112,255,0.28)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background   = 'rgba(255,255,255,0.03)';
                    e.currentTarget.style.borderColor  = 'rgba(255,255,255,0.07)';
                  }}
                >
                  <div
                    style={{
                      width: 32, height: 32, borderRadius: 10,
                      background: 'rgba(113,112,255,0.14)',
                      border: '1px solid rgba(113,112,255,0.28)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}
                  >
                    <Lock size={14} color="#818cf8" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#fff', lineHeight: 1 }}>{t('auth.login.forgotTitle')}</p>
                    <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 3 }}>{t('auth.login.forgotSub')}</p>
                  </div>
                  <ChevronRight size={15} color="rgba(255,255,255,0.22)" />
                </div>
              </Link>

              {/* Submit */}
              <EncryptButton
                type="submit"
                disabled={isLoading}
                isLoading={isLoading}
                targetText={t('auth.login.signIn')}
                icon={null}
                className="w-full mt-1 border-none py-3 shadow-[0_4px_24px_rgba(99,102,241,0.38)] !bg-gradient-to-br !from-indigo-500 !to-indigo-600 !text-white hover:!from-indigo-400 hover:!to-indigo-500"
              />
            </form>

            {/* Bottom links */}
            <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'rgba(255,255,255,0.25)' }}>
              {t('auth.login.newToCypher')}{' '}
              <Link
                to="/explore"
                style={{ color: '#828fff' }}
                onMouseEnter={(e) => (e.target.style.color = '#a8aff8')}
                onMouseLeave={(e) => (e.target.style.color = '#828fff')}
              >
                {t('auth.login.exploreOffer')}
              </Link>
            </p>
          </div>

          {/* Right: stats */}
          <div className="hidden xl:flex" style={{ alignItems: 'center' }}>
            <StatCards />
          </div>
        </main>

        {/* Bottom bar */}
        <footer
          style={{
            textAlign: 'center', paddingBottom: 20,
            fontSize: 11, color: 'rgba(255,255,255,0.18)',
          }}
        >
          {t('auth.login.footerNote')}
          &nbsp;·&nbsp;
          <Link to="/privacy" style={{ color: 'rgba(255,255,255,0.28)' }}>{t('footer.privacy')}</Link>
          &nbsp;·&nbsp;
          <Link to="/terms"   style={{ color: 'rgba(255,255,255,0.28)' }}>{t('footer.terms')}</Link>
        </footer>
      </div>
    </div>
  );
}
