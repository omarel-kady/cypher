import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authApi } from '../../api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Shield, Loader2, Lock, KeyRound, Building2, UserRound,
  AlertCircle, Bug, DollarSign, Users, Zap, Eye, EyeOff,
  CheckCircle, TrendingUp, FileText, Globe, ArrowRight
} from 'lucide-react';
import { toast } from 'react-toastify';
import { ErrorMsg } from '../../components/common';

// ── Schema ────────────────────────────────────────────────────────────────────
const registerSchema = z.object({
  email:            z.string().email('Invalid email'),
  password:         z.string()
    .min(10, 'Password must be at least 10 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
  confirm_password: z.string(),
  full_name:        z.string().min(2, 'Full name is required'),
  username:         z.string().min(3, 'Username must be at least 3 characters'),
  user_type:        z.enum(['RESEARCHER', 'ORG_MEMBER']),
  org_name:         z.string().optional(),
  invitation_code:  z.string().optional(),
  invitation_token: z.string().optional(),
  tos_accepted:     z.literal(true, { errorMap: () => ({ message: 'You must accept the Terms of Service' }) }),
}).refine((data) => data.password === data.confirm_password, {
  message: "Passwords don't match",
  path:    ['confirm_password'],
}).refine((data) => {
  if (data.user_type === 'ORG_MEMBER') {
    return !!data.org_name || !!data.invitation_code || !!data.invitation_token;
  }
  return true;
}, {
  message: 'Organization name or Invitation code is required',
  path:    ['org_name'],
});

// ── Matrix Rain (reusable) ────────────────────────────────────────────────────
function MatrixRain({ mode }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const drops = [];
    let frame;

    const init = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      const cols = Math.floor(canvas.width / 14);
      drops.length = 0;
      for (let i = 0; i < cols; i++) drops.push(Math.random() * -(canvas.height / 14));
    };
    init();

    const CHARS = 'アイウエオカキクケコABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*<>/|\\{}[]01';

    const draw = () => {
      ctx.fillStyle = 'rgba(8,9,10,0.055)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = '13px "Courier New",monospace';

      const [r, g, b] = mode === 'emerald' ? [16, 185, 129] : [113, 112, 255];

      drops.forEach((y, i) => {
        const ch    = CHARS[Math.floor(Math.random() * CHARS.length)];
        const alpha = 0.12 + Math.random() * 0.45;

        ctx.fillStyle = Math.random() > 0.985
          ? 'rgba(255,255,255,0.9)'
          : `rgba(${r},${g},${b},${alpha})`;

        ctx.fillText(ch, i * 14, y * 14);

        if (y * 14 > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.55;
      });

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    const ro = new ResizeObserver(init);
    ro.observe(canvas);
    return () => { cancelAnimationFrame(frame); ro.disconnect(); };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
}

// ── HUD corner brackets ───────────────────────────────────────────────────────
function HudCorners({ color }) {
  const size = 18;
  const t = `1px solid ${color}`;
  const corners = [
    { top: 8, left:  8, borderTop: t, borderLeft:  t },
    { top: 8, right: 8, borderTop: t, borderRight: t },
    { bottom: 8, left:  8, borderBottom: t, borderLeft:  t },
    { bottom: 8, right: 8, borderBottom: t, borderRight: t },
  ];
  return (
    <>
      {corners.map((style, i) => (
        <div
          key={i}
          className="absolute pointer-events-none"
          style={{ width: size, height: size, ...style }}
        />
      ))}
    </>
  );
}

// ── Animated scan-line ────────────────────────────────────────────────────────
function ScanLine({ color }) {
  return (
    <div
      className="absolute left-0 right-0 pointer-events-none"
      style={{
        height: '2px',
        background: `linear-gradient(to right, transparent, ${color}60, transparent)`,
        animation: 'scanline 4s linear infinite',
      }}
    />
  );
}

// ── CSS keyframes injected once ───────────────────────────────────────────────
const KEYFRAMES = `
@keyframes scanline {
  0%   { top: 0%; opacity: 0; }
  5%   { opacity: 1; }
  95%  { opacity: 1; }
  100% { top: 100%; opacity: 0; }
}
@keyframes hudPulse {
  0%, 100% { opacity: 0.6; }
  50%       { opacity: 1; }
}
@keyframes glitchIn {
  0%   { clip-path: inset(40% 0 50% 0); transform: translateX(-4px); }
  20%  { clip-path: inset(0% 0 90% 0);  transform: translateX(4px);  }
  40%  { clip-path: inset(50% 0 10% 0); transform: translateX(0);    }
  60%  { clip-path: inset(20% 0 60% 0); transform: translateX(-2px); }
  80%  { clip-path: inset(0% 0 0% 0);   transform: translateX(0);    }
  100% { clip-path: inset(0% 0 0% 0);   transform: translateX(0);    }
}
`;

function InjectKeyframes() {
  useEffect(() => {
    if (document.getElementById('register-hud-kf')) return;
    const s = document.createElement('style');
    s.id = 'register-hud-kf';
    s.textContent = KEYFRAMES;
    document.head.appendChild(s);
    return () => s.remove();
  }, []);
  return null;
}

// ── Researcher Panel (no visible prop — position controlled by parent) ────────
function ResearcherPanel() {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: '#050506' }}
    >
      <MatrixRain mode="indigo" />
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 70% 70% at 50% 50%, transparent 25%, rgba(5,5,6,0.6) 65%, rgba(5,5,6,0.9) 100%)' }} />
      <div className="absolute inset-x-0 top-0 h-28 pointer-events-none" style={{ background: 'linear-gradient(to bottom, rgba(5,5,6,0.9), transparent)' }} />
      <div className="absolute inset-x-0 bottom-0 h-28 pointer-events-none" style={{ background: 'linear-gradient(to top, rgba(5,5,6,0.9), transparent)' }} />

      <ScanLine color="#7170ff" />
      <HudCorners color="rgba(113,112,255,0.35)" />

      <div className="absolute inset-0 flex flex-col items-center justify-center p-10 gap-7">
        <div className="relative flex items-center justify-center">
          <div className="absolute w-36 h-36 rounded-full" style={{ border: '1px solid rgba(113,112,255,0.22)', animation: 'spin 18s linear infinite' }}>
            {[0, 90, 180, 270].map((deg) => (
              <div key={deg} className="absolute w-1.5 h-1.5 rounded-full" style={{ background: '#7170ff', top: '50%', left: '50%', transform: `rotate(${deg}deg) translateX(67px) translateY(-3px)` }} />
            ))}
          </div>
          <div className="absolute w-24 h-24 rounded-full" style={{ border: '1px solid rgba(113,112,255,0.12)', animation: 'spin 12s linear infinite reverse' }} />
          <div className="relative w-20 h-20 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #5e6ad2, #4338ca)', boxShadow: '0 0 50px rgba(113,112,255,0.5), 0 0 100px rgba(94,106,210,0.18)', border: '1px solid rgba(113,112,255,0.4)' }}>
            <Bug size={34} className="text-white" />
          </div>
        </div>

        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full mb-3" style={{ background: 'rgba(113,112,255,0.14)', color: '#a8aff8', border: '1px solid rgba(113,112,255,0.28)' }}>
            <Bug size={11} /> For Ethical Hackers
          </div>
          <h2 className="text-2xl font-extrabold text-white mb-1.5 tracking-tight">Become a Hunter</h2>
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.38)' }}>Find vulnerabilities. Build reputation. Get paid.</p>
        </div>

        <div className="flex flex-col gap-2.5 w-full max-w-xs">
          {[
            { icon: Users,      value: '2,400+',  label: 'Active researchers', color: '#7170ff' },
            { icon: Bug,        value: '12,800+', label: 'Bugs found & fixed', color: '#a78bfa' },
            { icon: DollarSign, value: '$4.2M+',  label: 'Total paid out',     color: '#818cf8' },
          ].map((stat) => { const SI = stat.icon; return (
            <div key={stat.label} className="flex items-center gap-3 rounded-xl px-4 py-2.5" style={{ background: 'rgba(113,112,255,0.07)', border: '1px solid rgba(113,112,255,0.13)' }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: stat.color + '20', border: `1px solid ${stat.color}38` }}><SI size={13} style={{ color: stat.color }} /></div>
              <div><p className="text-sm font-bold text-white leading-none">{stat.value}</p><p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>{stat.label}</p></div>
            </div>
          ); })}
        </div>

        <div className="w-full max-w-xs rounded-xl overflow-hidden" style={{ background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(113,112,255,0.15)' }}>
          <div className="flex items-center gap-1.5 px-3 py-2" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            {['#ff5f57','#febc2e','#28c840'].map((c) => <div key={c} className="w-2.5 h-2.5 rounded-full" style={{ background: c }} />)}
          </div>
          <div className="px-3 py-2.5 space-y-1 font-mono text-xs">
            <p style={{ color: 'rgba(255,255,255,0.3)' }}><span style={{ color: '#10b981' }}>$</span> cypher find --scope web --severity critical</p>
            <p style={{ color: '#10b981' }}>  ✓ 3 programs matched</p>
            <p style={{ color: '#7170ff' }}>  → Applying to FinTech Corp...</p>
            <p style={{ color: '#a78bfa' }}>  ✓ Access granted</p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-5 left-0 right-0 flex items-center justify-center gap-2">
        <div className="w-5 h-5 rounded bg-indigo-600 flex items-center justify-center"><Shield size={11} className="text-white" /></div>
        <span className="text-xs font-bold text-white">Cypher</span>
        <span className="text-xs ml-1" style={{ color: 'rgba(255,255,255,0.22)' }}>Security Platform</span>
      </div>
    </div>
  );
}

// ── Organization Panel ────────────────────────────────────────────────────────
function OrganizationPanel() {
  const reports  = [
    { title: 'SQL Injection in Auth API', severity: 'critical', id: '#REP-091' },
    { title: 'Stored XSS in Comments',    severity: 'high',     id: '#REP-090' },
    { title: 'IDOR in User Profile',      severity: 'medium',   id: '#REP-089' },
  ];
  const sevColor = { critical: '#ef4444', high: '#f97316', medium: '#eab308' };

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: '#050a07' }}
    >
      <MatrixRain mode="emerald" />
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 70% 70% at 50% 50%, transparent 25%, rgba(5,10,7,0.62) 65%, rgba(5,10,7,0.9) 100%)' }} />
      <div className="absolute inset-x-0 top-0 h-28 pointer-events-none" style={{ background: 'linear-gradient(to bottom, rgba(5,10,7,0.9), transparent)' }} />
      <div className="absolute inset-x-0 bottom-0 h-28 pointer-events-none" style={{ background: 'linear-gradient(to top, rgba(5,10,7,0.9), transparent)' }} />

      <ScanLine color="#10b981" />
      <HudCorners color="rgba(16,185,129,0.35)" />

      <div className="absolute inset-0 flex flex-col items-center justify-center p-10 gap-6">
        <div className="relative flex items-center justify-center">
          <div className="absolute w-36 h-36 rounded-full" style={{ border: '1px solid rgba(16,185,129,0.22)', animation: 'spin 18s linear infinite' }}>
            {[0, 90, 180, 270].map((deg) => (
              <div key={deg} className="absolute w-1.5 h-1.5 rounded-full" style={{ background: '#10b981', top: '50%', left: '50%', transform: `rotate(${deg}deg) translateX(67px) translateY(-3px)` }} />
            ))}
          </div>
          <div className="absolute w-24 h-24 rounded-full" style={{ border: '1px solid rgba(16,185,129,0.12)', animation: 'spin 12s linear infinite reverse' }} />
          <div className="relative w-20 h-20 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #059669, #047857)', boxShadow: '0 0 50px rgba(16,185,129,0.5), 0 0 100px rgba(5,150,105,0.18)', border: '1px solid rgba(16,185,129,0.4)' }}>
            <Building2 size={34} className="text-white" />
          </div>
        </div>

        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full mb-3" style={{ background: 'rgba(16,185,129,0.12)', color: '#34d399', border: '1px solid rgba(16,185,129,0.28)' }}>
            <Building2 size={11} /> For Companies
          </div>
          <h2 className="text-2xl font-extrabold text-white mb-1.5 tracking-tight">Secure Your Platform</h2>
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.38)' }}>Launch programs. Find vulnerabilities. Stay protected.</p>
        </div>

        <div className="w-full max-w-xs rounded-2xl overflow-hidden" style={{ background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(16,185,129,0.15)' }}>
          <div className="flex items-center justify-between px-3 py-2.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.3)' }}>
            <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.45)' }}>Program Dashboard</span>
            <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /><span className="text-xs text-emerald-400 font-mono">LIVE</span></div>
          </div>
          <div className="grid grid-cols-2 gap-2 p-3">
            {[{ label: 'Reports', value: '12', color: '#10b981' }, { label: 'Resolved', value: '48', color: '#10b981' }].map(({ label, value, color }) => (
              <div key={label} className="rounded-lg p-2 text-center" style={{ background: color + '0d', border: `1px solid ${color}1a` }}>
                <p className="text-base font-bold text-white">{value}</p>
                <p className="text-xs" style={{ color }}>{label}</p>
              </div>
            ))}
          </div>
          <div className="px-3 pb-3 space-y-1.5">
            {reports.map(({ title, severity, id }) => (
              <div key={id} className="flex items-center justify-between rounded-lg px-2.5 py-1.5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div>
                  <p className="text-xs text-white font-medium leading-none">{title}</p>
                  <p className="text-xs mt-0.5 font-mono" style={{ color: 'rgba(255,255,255,0.25)' }}>{id}</p>
                </div>
                <span className="text-xs px-1.5 py-0.5 rounded-full ml-2 flex-shrink-0" style={{ background: sevColor[severity] + '18', color: sevColor[severity], border: `1px solid ${sevColor[severity]}30`, fontSize: '9px', fontWeight: 600 }}>{severity}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3 w-full max-w-xs">
          {[
            { icon: Users,       value: '380+',  label: 'Organizations', color: '#10b981' },
            { icon: CheckCircle, value: '98.7%', label: 'Resolved',      color: '#34d399' },
            { icon: Zap,         value: '36hrs', label: 'Triage SLA',    color: '#6ee7b7' },
          ].map((stat) => { const SI = stat.icon; return (
            <div key={stat.label} className="flex-1 rounded-xl px-2 py-2.5 text-center" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.12)' }}>
              <SI size={14} className="mx-auto mb-1" style={{ color: stat.color }} />
              <p className="text-sm font-bold text-white leading-none">{stat.value}</p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.28)', fontSize: '10px' }}>{stat.label}</p>
            </div>
          ); })}
        </div>
      </div>

      <div className="absolute bottom-5 left-0 right-0 flex items-center justify-center gap-2">
        <div className="w-5 h-5 rounded flex items-center justify-center" style={{ background: '#059669' }}><Shield size={11} className="text-white" /></div>
        <span className="text-xs font-bold text-white">Cypher</span>
        <span className="text-xs ml-1" style={{ color: 'rgba(255,255,255,0.22)' }}>Security Platform</span>
      </div>
    </div>
  );
}

// ── Sliding Panel Container ───────────────────────────────────────────────────
// Researcher slides left ↔ Organization slides right (translateX)
function SlidingPanelContainer({ isOrg }) {
  const EASE = 'cubic-bezier(0.77, 0, 0.175, 1)';
  const DUR  = '0.72s';

  // accent that drives the HUD status bar colour
  const accent     = isOrg ? '#10b981' : '#7170ff';
  const accentFade = isOrg ? 'rgba(16,185,129,0.18)' : 'rgba(113,112,255,0.18)';

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ background: '#050506' }}>
      <InjectKeyframes />

      {/* ── Researcher panel — slides out LEFT when org is active ── */}
      <div
        style={{
          position: 'absolute', inset: 0,
          transform:  isOrg ? 'translateX(-100%)' : 'translateX(0)',
          transition: `transform ${DUR} ${EASE}`,
          willChange: 'transform',
        }}
      >
        <ResearcherPanel />
      </div>

      {/* ── Organization panel — slides in from RIGHT when org is active ── */}
      <div
        style={{
          position: 'absolute', inset: 0,
          transform:  isOrg ? 'translateX(0)' : 'translateX(100%)',
          transition: `transform ${DUR} ${EASE}`,
          willChange: 'transform',
        }}
      >
        <OrganizationPanel />
      </div>

      {/* ── HUD top status bar (always on top) ── */}
      <div
        className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-5 py-3 pointer-events-none"
        style={{ borderBottom: `1px solid ${accentFade}`, background: 'rgba(8,9,10,0.6)', backdropFilter: 'blur(8px)', transition: `border-color 0.5s ease` }}
      >
        {/* Left: live dot + label */}
        <div className="flex items-center gap-2">
          <div
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: accent, boxShadow: `0 0 6px ${accent}`, animation: 'hudPulse 2s ease-in-out infinite', transition: 'background 0.5s ease, box-shadow 0.5s ease' }}
          />
          <span className="text-xs font-mono font-semibold tracking-widest" style={{ color: accent, transition: 'color 0.5s ease' }}>
            {isOrg ? 'ORG_MODE' : 'RESEARCHER_MODE'}
          </span>
        </div>
        {/* Center: sliding role pill */}
        <div className="flex items-center gap-1 rounded-full px-1 py-1" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
          {[
            { label: 'Researcher', isActive: !isOrg },
            { label: 'Organization', isActive: isOrg },
          ].map(({ label, isActive }) => (
            <span
              key={label}
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full transition-all duration-500"
              style={{
                background: isActive ? accent + '22' : 'transparent',
                color: isActive ? accent : 'rgba(255,255,255,0.28)',
                border: isActive ? `1px solid ${accent}40` : '1px solid transparent',
              }}
            >
              {label}
            </span>
          ))}
        </div>
        {/* Right: signal bars decoration */}
        <div className="flex items-end gap-0.5">
          {[3, 5, 7, 9].map((h, i) => (
            <div
              key={i}
              style={{
                width: 3,
                height: h,
                borderRadius: 1,
                background: i < 3 ? accent : 'rgba(255,255,255,0.12)',
                transition: 'background 0.5s ease',
              }}
            />
          ))}
        </div>
      </div>

      {/* ── Edge glow that transitions colour ── */}
      <div
        className="absolute inset-y-0 right-0 w-px pointer-events-none z-10"
        style={{ background: `linear-gradient(to bottom, transparent, ${accent}50, transparent)`, transition: 'background 0.5s ease' }}
      />
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function Register() {
  const [isLoading,    setIsLoading]    = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const urlToken = searchParams.get('token') || '';
  const urlCode  = searchParams.get('code')  || '';
  const urlEmail = searchParams.get('email') || '';

  const hasInviteFromUrl = !!(urlToken || urlCode);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      user_type:        hasInviteFromUrl ? 'ORG_MEMBER' : 'RESEARCHER',
      email:            urlEmail,
      invitation_code:  urlCode,
      invitation_token: urlToken,
    },
  });

  useEffect(() => {
    if (urlToken) setValue('invitation_token', urlToken);
    if (urlCode)  setValue('invitation_code',  urlCode);
    if (urlEmail) setValue('email',             urlEmail);
    if (hasInviteFromUrl) setValue('user_type', 'ORG_MEMBER');
  }, [urlToken, urlCode, urlEmail, hasInviteFromUrl, setValue]);

  const watchUserType = watch('user_type');
  const watchOrgName  = watch('org_name');
  const watchInvCode  = watch('invitation_code');

  const isOrg        = watchUserType === 'ORG_MEMBER';
  const accentColor  = isOrg ? '#10b981' : '#7170ff';
  const accentLight  = isOrg ? '#34d399' : '#a8aff8';

  const onSubmit = async (data) => {
    if (!data.org_name)         delete data.org_name;
    if (!data.invitation_code)  delete data.invitation_code;
    if (!data.invitation_token) delete data.invitation_token;
    if (!data.alias)            delete data.alias;

    try {
      setIsLoading(true);
      await authApi.register(data);
      navigate('/verify-email', { state: { email: data.email, pending: true } });
    } catch (err) {
      toast.error(err.userMessage || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen flex overflow-hidden" style={{ backgroundColor: '#08090a' }}>

      {/* Left visual panel — sliding between researcher ↔ organization */}
      <div className="hidden lg:block relative" style={{ width: '48%', height: '100vh' }}>
        <SlidingPanelContainer isOrg={isOrg} />
      </div>

      {/* Right form panel */}
      <div
        className="flex-1 flex items-start justify-center px-6 py-10 overflow-y-auto"
        style={{ backgroundColor: '#08090a', height: '100vh' }}
      >
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-6">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: accentColor }}
            >
              <Shield size={17} className="text-white" />
            </div>
            <span className="text-lg font-bold text-white">Cypher</span>
          </div>

          {/* Heading */}
          <div className="mb-6">
            <h1 className="text-3xl font-extrabold text-white mb-2">Create account</h1>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-medium transition-colors"
                style={{ color: accentColor }}
                onMouseEnter={(e) => (e.target.style.color = accentLight)}
                onMouseLeave={(e) => (e.target.style.color = accentColor)}
              >
                Sign in
              </Link>
            </p>
          </div>

          {/* Invitation banner */}
          {hasInviteFromUrl && (
            <div
              className="flex items-center gap-3 p-3.5 rounded-xl mb-5 text-sm"
              style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}
            >
              <KeyRound className="h-4 w-4 text-teal-400 flex-shrink-0" />
              <p className="text-teal-300">
                You've been invited to join an organization. Complete registration to accept.
              </p>
            </div>
          )}

          {/* Hidden invitation_token */}
          <input type="hidden" {...register('invitation_token')} />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

            {/* Role selector */}
            {!hasInviteFromUrl && (
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  I am joining as
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'RESEARCHER', icon: UserRound, label: 'Researcher', sub: 'Hunt bugs, earn bounties' },
                    { value: 'ORG_MEMBER',  icon: Building2, label: 'Organization', sub: 'Host programs, stay secure' },
                  ].map((opt) => {
                    const RoleIcon = opt.icon;
                    const selected = watchUserType === opt.value;
                    const selColor = opt.value === 'ORG_MEMBER' ? '#10b981' : '#7170ff';
                    return (
                      <label
                        key={opt.value}
                        className="cursor-pointer rounded-xl p-4 flex flex-col items-center gap-2 transition-all"
                        style={{
                          border: `1px solid ${selected ? selColor + '70' : 'rgba(255,255,255,0.08)'}`,
                          background: selected ? selColor + '0f' : 'rgba(255,255,255,0.02)',
                          boxShadow: selected ? `0 0 24px ${selColor}18` : 'none',
                        }}
                      >
                        <input type="radio" value={opt.value} {...register('user_type')} className="sr-only" />
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center"
                          style={{
                            background: selected ? selColor + '22' : 'rgba(255,255,255,0.05)',
                            border: `1px solid ${selected ? selColor + '40' : 'rgba(255,255,255,0.08)'}`,
                          }}
                        >
                          <RoleIcon size={18} style={{ color: selected ? selColor : 'rgba(255,255,255,0.4)' }} />
                        </div>
                        <span
                          className="font-semibold text-sm"
                          style={{ color: selected ? '#fff' : 'rgba(255,255,255,0.5)' }}
                        >
                          {opt.label}
                        </span>
                        <span
                          className="text-xs text-center leading-tight"
                          style={{ color: selected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.25)' }}
                        >
                          {opt.sub}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Full name + Username */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Full Name
                </label>
                <input {...register('full_name')} className={`input w-full ${errors.full_name ? 'border-red-500/50' : ''}`} placeholder="John Doe" style={{ height: '42px' }} />
                <ErrorMsg message={errors.full_name?.message} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Username
                </label>
                <input {...register('username')} className={`input w-full ${errors.username ? 'border-red-500/50' : ''}`} placeholder="johndoe" style={{ height: '42px' }} />
                <ErrorMsg message={errors.username?.message} />
              </div>
            </div>

            {/* Email + Password */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Email
                </label>
                <div className="relative">
                  <input
                    {...register('email')}
                    type="email"
                    className={`input w-full ${urlEmail ? 'pr-8 opacity-70 cursor-not-allowed' : ''}`}
                    placeholder="you@example.com"
                    readOnly={!!urlEmail}
                    style={{ height: '42px' }}
                  />
                  {urlEmail && (
                    <Lock className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-500" />
                  )}
                </div>
                <ErrorMsg message={errors.email?.message} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Password
                </label>
                <div className="relative">
                  <input
                    {...register('password')}
                    type={showPassword ? 'text' : 'password'}
                    className={`input w-full pr-9 ${errors.password ? 'border-red-500/50' : ''}`}
                    placeholder="10+ chars (A, a, 1)"
                    style={{ height: '42px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2"
                    style={{ color: 'rgba(255,255,255,0.3)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.65)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.3)')}
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <ErrorMsg message={errors.password?.message} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    {...register('confirm_password')}
                    type={showPassword ? 'text' : 'password'}
                    className={`input w-full pr-9 ${errors.confirm_password ? 'border-red-500/50' : ''}`}
                    placeholder="••••••••"
                    style={{ height: '42px' }}
                  />
                </div>
                <ErrorMsg message={errors.confirm_password?.message} />
              </div>
            </div>


            {/* Organization section */}
            {watchUserType === 'ORG_MEMBER' && (
              <div
                className="rounded-xl p-4 space-y-4"
                style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.18)' }}
              >
                <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-emerald-400" />
                  Organization Details
                </h4>

                {urlToken ? (
                  <div
                    className="flex items-center gap-2 text-xs rounded-lg px-3 py-2"
                    style={{ background: 'rgba(20,184,166,0.1)', color: '#2dd4bf', border: '1px solid rgba(20,184,166,0.25)' }}
                  >
                    <KeyRound className="h-3.5 w-3.5 flex-shrink-0" />
                    Joining via invitation link — no extra details needed.
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-1.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                        Organization Name <span style={{ color: 'rgba(255,255,255,0.3)' }}>(Create new)</span>
                      </label>
                      <input
                        {...register('org_name')}
                        className="input w-full"
                        placeholder="Acme Corp"
                        disabled={!!watchInvCode}
                        style={{ height: '42px' }}
                      />
                      {errors.org_name && (
                        <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.org_name.message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
                      <span className="text-xs font-medium px-2" style={{ color: 'rgba(255,255,255,0.28)' }}>OR JOIN EXISTING</span>
                      <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1.5 flex items-center gap-1.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                        <KeyRound className="h-3.5 w-3.5 text-teal-400" />
                        Invitation Code
                      </label>
                      <input
                        {...register('invitation_code')}
                        className="input w-full font-mono tracking-widest"
                        placeholder="e.g. A3BX9K2FPQ"
                        disabled={!!watchOrgName}
                        style={{ height: '42px', textTransform: 'uppercase' }}
                        onChange={(e) => setValue('invitation_code', e.target.value.toUpperCase())}
                      />
                      <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,0.28)' }}>
                        Paste the code shared by your team.
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ToS */}
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="tos"
                {...register('tos_accepted')}
                className="mt-0.5 h-4 w-4 rounded"
                style={{ accentColor }}
              />
              <label htmlFor="tos" className="text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>
                I agree to the{' '}
                <Link to="/terms" style={{ color: accentColor }} className="hover:underline">Terms of Service</Link>
                {' '}and{' '}
                <Link to="/privacy" style={{ color: accentColor }} className="hover:underline">Privacy Policy</Link>
              </label>
            </div>
            <ErrorMsg message={errors.tos_accepted?.message} />

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-white transition-all"
              style={{
                background: isLoading
                  ? accentColor + '55'
                  : isOrg
                  ? 'linear-gradient(135deg, #059669, #047857)'
                  : 'linear-gradient(135deg, #6366f1, #5e6ad2)',
                boxShadow: isLoading ? 'none' : `0 4px 24px ${accentColor}38`,
                cursor: isLoading ? 'not-allowed' : 'pointer',
              }}
            >
              {isLoading ? (
                <Loader2 className="animate-spin h-5 w-5" />
              ) : (
                <>Create Account <ArrowRight size={16} /></>
              )}
            </button>
          </form>

          {/* Explore link */}
          <p className="text-center mt-5 text-xs" style={{ color: 'rgba(255,255,255,0.22)' }}>
            Learn what Cypher offers before registering?{' '}
            <Link
              to="/explore"
              style={{ color: accentColor }}
              onMouseEnter={(e) => (e.target.style.color = accentLight)}
              onMouseLeave={(e) => (e.target.style.color = accentColor)}
            >
              Explore roles →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
