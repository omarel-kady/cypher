import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authApi } from '../../api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Shield, Loader2, Lock, KeyRound, Building2, UserRound,
  AlertCircle, Bug, DollarSign, Users, Zap, Eye, EyeOff,
  CheckCircle, TrendingUp, FileText, Globe, ArrowRight,
  Target, Activity, Mail
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { ErrorMsg } from '../../components/common';

// ── Schema ────────────────────────────────────────────────────────────────────
const registerSchema = z.object({
  email:            z.string().email('Invalid email address'),
  password:         z.string()
    .min(10, 'Security protocol requires 10+ characters')
    .regex(/[A-Z]/, 'Include at least one uppercase char')
    .regex(/[a-z]/, 'Include at least one lowercase char')
    .regex(/[0-9]/, 'Include at least one digit'),
  confirm_password: z.string(),
  full_name:        z.string().min(2, 'Identification name required'),
  username:         z.string().min(3, 'Username must be 3+ characters'),
  user_type:        z.enum(['RESEARCHER', 'ORG_MEMBER']),
  org_name:         z.string().optional(),
  invitation_code:  z.string().optional(),
  invitation_token: z.string().optional(),
  tos_accepted:     z.literal(true, { errorMap: () => ({ message: 'Authorization requires protocol acceptance' }) }),
}).refine((data) => data.password === data.confirm_password, {
  message: "Synchronisation failed: Passwords mismatch",
  path:    ['confirm_password'],
}).refine((data) => {
  if (data.user_type === 'ORG_MEMBER') {
    return !!data.org_name || !!data.invitation_code || !!data.invitation_token;
  }
  return true;
}, {
  message: 'Deployment requires Org name or Access code',
  path:    ['org_name'],
});

// ── UI Components ─────────────────────────────────────────────────────────────

function PremiumInput({ label, error, icon: Icon, onClickIcon, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="space-y-2 w-full">
      <div className="flex justify-between items-center px-1">
        <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] leading-none">
          {label}
        </label>
        {error && (
          <motion.span 
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-[9px] font-black text-red-500 uppercase tracking-tight"
          >
            {error}
          </motion.span>
        )}
      </div>
      <div className="relative group">
        <div 
          className={`absolute inset-0 rounded-xl transition-all duration-500 pointer-events-none ${focused ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.98]'}`} 
          style={{ 
            boxShadow: `0 0 20px var(--accent-color)22`,
            border: `1px solid var(--accent-color)44` 
          }} 
        />
        <input
          {...props}
          onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
          className={`relative w-full bg-white/[0.02] border ${error ? 'border-red-500/40' : 'border-white/5'} hover:border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-700 outline-none transition-all focus:bg-white/[0.04] backdrop-blur-sm`}
        />
        {Icon && (
          <div 
            onClick={onClickIcon}
            className={`absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer transition-colors ${focused ? 'text-white' : 'text-gray-600 hover:text-gray-400'}`}
          >
            <Icon size={16} />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Matrix Rain (Optimized) ──────────────────────────────────────────────────
function MatrixRain({ mode }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let frame;
    const drops = [];

    const init = () => {
      canvas.width = canvas.parentElement.offsetWidth;
      canvas.height = canvas.parentElement.offsetHeight;
      const cols = Math.floor(canvas.width / 18);
      drops.length = 0;
      for (let i = 0; i < cols; i++) drops.push(Math.random() * -30);
    };

    const draw = () => {
      ctx.fillStyle = 'rgba(8, 9, 10, 0.2)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = '15px monospace';
      
      const color = mode === 'emerald' ? '#10b981' : '#7170ff';
      ctx.fillStyle = color + '22';

      drops.forEach((y, i) => {
        const text = String.fromCharCode(0x30A0 + Math.random() * 96);
        ctx.fillText(text, i * 18, y * 18);
        if (y * 18 > canvas.height && Math.random() > 0.985) drops[i] = 0;
        drops[i] += 0.85;
      });
      frame = requestAnimationFrame(draw);
    };

    init();
    draw();
    const handleResize = () => init();
    window.addEventListener('resize', handleResize);
    return () => { 
      cancelAnimationFrame(frame); 
      window.removeEventListener('resize', handleResize); 
    };
  }, [mode]);

  return <canvas ref={canvasRef} className="absolute inset-0 opacity-50 pointer-events-none" />;
}

// ── Role Specific Panels ─────────────────────────────────────────────────────

function ResearcherPanel() {
  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="absolute inset-0 bg-[#08090a] flex flex-col items-center justify-center p-12 overflow-hidden"
    >
      <MatrixRain mode="indigo" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#08090a] via-transparent to-[#08090a]/40" />
      
      <div className="relative z-10 w-full max-w-sm flex flex-col items-center gap-10">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 15 }}
          className="relative"
        >
          <div className="absolute -inset-12 bg-indigo-500/10 blur-[80px] animate-pulse rounded-full" />
          <div className="w-28 h-28 rounded-[38px] bg-indigo-600 border border-indigo-400/20 flex items-center justify-center shadow-3xl relative z-10">
            <Bug size={48} className="text-white" />
          </div>
          <div className="absolute top-0 right-0 w-8 h-8 rounded-full bg-indigo-500 border-2 border-[#08090a] flex items-center justify-center translate-x-2 -translate-y-2">
            <Zap size={14} className="text-white fill-white" />
          </div>
        </motion.div>

        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-black text-indigo-400 uppercase tracking-[0.25em]">
            <Target size={12} /> Active Infiltration mode
          </div>
          <h2 className="text-5xl font-black text-white tracking-tighter uppercase italic leading-none">Become a<br/>Hunter</h2>
          <p className="text-sm text-gray-400 font-medium tracking-tight">
            Build your reputation. Secure the world.<br/>Get rewarded for elite discoveries.
          </p>
        </div>

        <div className="w-full space-y-3">
          {[
            { label: 'Active Researchers', value: '24,000+', icon: Users, color: 'text-indigo-400' },
            { label: 'Bounties Processed', value: '$128.4M+', icon: DollarSign, color: 'text-amber-400' },
            { label: 'Avg Triage SLA', value: '2.4 Hours', icon: Zap, color: 'text-red-400' },
          ].map((item, i) => (
            <motion.div 
              key={item.label}
              initial={{ x: -30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 + (0.1 * i) }}
              className="group flex items-center justify-between p-5 bg-white/[0.01] border border-white/5 rounded-3xl transition-all hover:bg-white/[0.03] hover:border-indigo-500/20"
            >
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-white/5 group-hover:bg-indigo-500/10 transition-colors">
                  <item.icon size={16} className={item.color} />
                </div>
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest leading-none">{item.label}</span>
              </div>
              <span className="text-sm font-black text-white tracking-widest">{item.value}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function OrganizationPanel() {
  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="absolute inset-0 bg-[#08090a] flex flex-col items-center justify-center p-12 overflow-hidden"
    >
      <MatrixRain mode="emerald" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#08090a] via-transparent to-[#08090a]/40" />
      
      <div className="relative z-10 w-full max-w-sm flex flex-col items-center gap-10">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 15 }}
          className="relative"
        >
          <div className="absolute -inset-12 bg-emerald-500/10 blur-[80px] animate-pulse rounded-full" />
          <div className="w-28 h-28 rounded-[38px] bg-emerald-600 border border-emerald-400/20 flex items-center justify-center shadow-3xl relative z-10">
            <Building2 size={48} className="text-white" />
          </div>
          <div className="absolute top-0 right-0 w-8 h-8 rounded-full bg-emerald-500 border-2 border-[#08090a] flex items-center justify-center translate-x-2 -translate-y-2">
            <Shield size={14} className="text-white fill-white" />
          </div>
        </motion.div>

        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-black text-emerald-400 uppercase tracking-[0.25em]">
            <CheckCircle size={12} /> Secure Infrastructure Mode
          </div>
          <h2 className="text-5xl font-black text-white tracking-tighter uppercase italic leading-none">Protect The<br/>Core</h2>
          <p className="text-sm text-gray-400 font-medium tracking-tight">
            Deploy private programs. Identify vulnerabilities.<br/>Fortress your organizational perimeter.
          </p>
        </div>

        <div className="w-full space-y-3">
          {[
            { label: 'Secured Entities', value: '480 Brands', icon: Shield, color: 'text-emerald-400' },
            { label: 'Vulns Remediated', value: '185,000+', icon: Activity, color: 'text-amber-400' },
            { label: 'Security Dividend', value: 'Unlimited', icon: TrendingUp, color: 'text-indigo-400' },
          ].map((item, i) => (
            <motion.div 
              key={item.label}
              initial={{ x: 30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 + (0.1 * i) }}
              className="group flex items-center justify-between p-5 bg-white/[0.01] border border-white/5 rounded-3xl transition-all hover:bg-white/[0.03] hover:border-emerald-500/20"
            >
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-white/5 group-hover:bg-emerald-500/10 transition-colors">
                  <item.icon size={16} className={item.color} />
                </div>
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest leading-none">{item.label}</span>
              </div>
              <span className="text-sm font-black text-white tracking-widest">{item.value}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ── Main Page Component ───────────────────────────────────────────────────────

export default function Register() {
  const [isLoading, setIsLoading] = useState(false);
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
      user_type: hasInviteFromUrl ? 'ORG_MEMBER' : 'RESEARCHER',
      email: urlEmail,
      invitation_code: urlCode,
      invitation_token: urlToken,
      tos_accepted: false,
    },
  });

  useEffect(() => {
    if (urlToken) setValue('invitation_token', urlToken);
    if (urlCode)  setValue('invitation_code',  urlCode);
    if (urlEmail) setValue('email', urlEmail);
    if (hasInviteFromUrl) setValue('user_type', 'ORG_MEMBER');
  }, [urlToken, urlCode, urlEmail, hasInviteFromUrl, setValue]);

  const watchUserType = watch('user_type');
  const watchOrgName  = watch('org_name');
  const watchInvCode  = watch('invitation_code');
  const watchTos      = watch('tos_accepted');

  const isOrg = watchUserType === 'ORG_MEMBER';
  const accentColor = isOrg ? '#10b981' : '#7170ff';

  const onSubmit = async (data) => {
    try {
      setIsLoading(true);
      await authApi.register(data);
      navigate('/verify-email', { state: { email: data.email, pending: true } });
    } catch (err) {
      toast.error(err.userMessage || 'System registration protocol failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="h-screen w-full flex overflow-hidden bg-[#08090a] selection:bg-indigo-500/30"
      style={{ '--accent-color': accentColor }}
    >
      
      {/* ── Left Visual Panel — Role Dependent (Desktop Only) ── */}
      <div className="hidden lg:block relative w-[48%] h-screen overflow-hidden border-r border-white/5">
        <AnimatePresence mode="wait">
          {isOrg ? <OrganizationPanel key="org" /> : <ResearcherPanel key="researcher" />}
        </AnimatePresence>
        
        {/* HUD Elements */}
        <div className="absolute inset-x-0 top-0 h-20 border-b border-white/5 z-20 flex items-center justify-between px-12 bg-black/20 backdrop-blur-xl">
          <div className="flex items-center gap-4">
             <div className="w-10 h-10 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-center">
                <Shield size={20} className={isOrg ? 'text-emerald-500' : 'text-indigo-500'} />
             </div>
             <div className="space-y-0.5">
               <span className="text-[10px] font-black text-white uppercase tracking-[0.4em] block">Cypher Core</span>
               <span className="text-[8px] font-bold text-gray-600 uppercase tracking-widest block">Deployment v2.4.0</span>
             </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end gap-1">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Protocol Signal</span>
              <div className="flex gap-0.5">
                {[1,2,3,4].map(i => <div key={i} className={`h-1.5 w-4 rounded-full transition-all ${i <= (isOrg ? 4 : 2) ? (isOrg ? 'bg-emerald-500 shadow-[0_0_8px_#10b98188]' : 'bg-indigo-500 shadow-[0_0_8px_#7170ff88]') : 'bg-white/5'}`} />)}
              </div>
            </div>
          </div>
        </div>
        
        {/* Bottom Lockup */}
        <div className="absolute bottom-10 left-0 right-0 z-20 flex justify-center">
           <Link to="/" className="group flex items-center gap-3 px-6 py-3 rounded-2xl bg-white/[0.01] border border-white/10 backdrop-blur-xl hover:border-white/20 transition-all">
             <div className={`w-2 h-2 rounded-full animate-pulse ${isOrg ? 'bg-emerald-500' : 'bg-indigo-500'}`} />
             <span className="text-[10px] font-black text-white uppercase tracking-[0.2em] group-hover:tracking-[0.25em] transition-all">Back to Landing Console</span>
           </Link>
        </div>
      </div>

      {/* ── Right Form Panel ── */}
      <div className="flex-1 h-screen overflow-y-auto scrollbar-hide flex flex-col items-center py-16 px-8 sm:px-16 lg:px-24">
        <div className="w-full max-w-lg space-y-12">
          
          {/* Header */}
          <div className="space-y-3">
             <motion.div 
               initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
               className="flex items-center gap-3"
             >
               <div className="h-0.5 w-12 bg-indigo-500/40" />
               <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.4em]">Initialize Registry</span>
             </motion.div>
             <h1 className="text-6xl font-black text-white tracking-tighter uppercase italic leading-[0.9]">
               Create<br/>Account
             </h1>
             <p className="text-gray-500 font-medium">
               Already authenticated? <Link to="/login" className="text-white hover:underline underline-offset-4 decoration-indigo-500/50">Login to your terminal</Link>
             </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-10">
            
            {/* Step Display */}
            <div className="grid grid-cols-2 gap-4 py-3 border-y border-white/5">
               <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black ${isOrg ? 'bg-emerald-600' : 'bg-indigo-600'} text-white shadow-lg`}>01</div>
                  <span className="text-[11px] font-black text-white uppercase tracking-widest italic">Identity Hub</span>
               </div>
               <div className="flex items-center gap-3 opacity-20">
                  <div className="w-8 h-8 rounded-xl border border-white/20 flex items-center justify-center text-xs font-black text-white">02</div>
                  <span className="text-[11px] font-black text-white uppercase tracking-widest italic">Verification</span>
               </div>
            </div>

            {/* Role Switcher */}
            {!hasInviteFromUrl && (
              <div className="space-y-4">
                <div className="relative p-1.5 bg-white/[0.02] border border-white/5 rounded-2xl flex gap-1 group">
                  <motion.div 
                    className="absolute inset-y-1.5 rounded-xl z-0"
                    initial={false}
                    animate={{ 
                      x: isOrg ? '100%' : '0%',
                      width: '50%',
                      left: isOrg ? '-1.5px' : '6px',
                      backgroundColor: isOrg ? 'rgba(16, 185, 129, 0.15)' : 'rgba(113, 112, 255, 0.15)',
                      border: isOrg ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(113, 112, 255, 0.3)'
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 40 }}
                  />
                  <button type="button" onClick={() => setValue('user_type', 'RESEARCHER')} className={`relative z-10 flex-1 flex items-center justify-center gap-3 py-4 rounded-xl transition-all ${!isOrg ? 'text-white' : 'text-gray-500 hover:text-gray-400'}`}>
                    <UserRound size={16} className={!isOrg ? 'text-indigo-400' : ''} />
                    <span className="text-[11px] font-black uppercase tracking-widest italic">Researcher</span>
                  </button>
                  <button type="button" onClick={() => setValue('user_type', 'ORG_MEMBER')} className={`relative z-10 flex-1 flex items-center justify-center gap-3 py-4 rounded-xl transition-all ${isOrg ? 'text-white' : 'text-gray-500 hover:text-gray-400'}`}>
                    <Building2 size={16} className={isOrg ? 'text-emerald-400' : ''} />
                    <span className="text-[11px] font-black uppercase tracking-widest italic">Organization</span>
                  </button>
                </div>
              </div>
            )}

            {/* Form Fields Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8">
               <PremiumInput label="Personnel Name" placeholder="ENTER IDENTIFICATION" error={errors.full_name?.message} {...register('full_name')} />
               <PremiumInput label="Tactical Alias" placeholder="UNIQUE_ID" error={errors.username?.message} {...register('username')} />
               
               <div className="sm:col-span-2">
                 <PremiumInput label="Communication Vector (Email)" placeholder="SECURE@NODE.IO" error={errors.email?.message} {...register('email')} icon={Mail} />
               </div>

               <PremiumInput 
                label="System Password" 
                type={showPassword ? 'text' : 'password'} 
                placeholder="************" 
                error={errors.password?.message} 
                {...register('password')} 
                icon={showPassword ? EyeOff : Eye} 
                onClickIcon={() => setShowPassword(!showPassword)}
               />
               <PremiumInput 
                label="Confirm Synchronicity" 
                type={showPassword ? 'text' : 'password'} 
                placeholder="************" 
                error={errors.confirm_password?.message} 
                {...register('confirm_password')} 
               />
            </div>

            {/* Org Section with high-end transition */}
            <AnimatePresence mode="wait">
              {isOrg && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  className="space-y-8 pt-8 border-t border-white/5 overflow-hidden"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <Building2 size={20} />
                    </div>
                    <div>
                      <h3 className="text-[11px] font-black text-white uppercase tracking-[0.2em] leading-none mb-1">Organizational Nexus</h3>
                      <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest leading-none">Register your agency or join a cluster</p>
                    </div>
                  </div>
                  
                  {!urlToken && (
                    <div className="grid grid-cols-1 gap-8 p-8 rounded-[40px] bg-white/[0.01] border border-white/5 shadow-inner">
                      <PremiumInput label="New Agency Identification" placeholder="ENTER ORG NAME" error={errors.org_name?.message} {...register('org_name')} disabled={!!watchInvCode} />
                      
                      <div className="flex items-center gap-6 opacity-30">
                        <div className="flex-1 h-px bg-white/10" />
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em]">CLUSTER_JOIN</span>
                        <div className="flex-1 h-px bg-white/10" />
                      </div>

                      <PremiumInput label="Invite Signal Code" placeholder="PASTE_NODE_CODE" error={errors.invitation_code?.message} {...register('invitation_code')} disabled={!!watchOrgName} />
                    </div>
                  )}
                  {urlToken && (
                    <div className="p-6 rounded-3xl bg-emerald-500/5 border border-emerald-500/20 flex items-center gap-4">
                      <CheckCircle size={18} className="text-emerald-500" />
                      <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest italic leading-tight">Unique Invitation Decrypted. Your account will link to the designated host organization upon activation.</span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Form Actions */}
            <div className="space-y-8">
              <div 
                onClick={() => setValue('tos_accepted', !watchTos)}
                className="flex items-start gap-4 p-5 bg-white/[0.02] border border-white/5 rounded-3xl group cursor-pointer hover:bg-white/[0.04] transition-all"
              >
                <div className={`mt-0.5 shrink-0 h-5 w-5 rounded-lg border flex items-center justify-center transition-all ${watchTos ? 'bg-white border-white text-black' : 'border-white/20 group-hover:border-white/40'}`}>
                   {watchTos && <CheckCircle size={12} />}
                </div>
                <div className="space-y-1">
                   <p className="text-[11px] font-bold text-gray-400 lowercase leading-tight">
                     I acknowledge and accept the <Link to="/terms" className="text-white underline underline-offset-4 decoration-indigo-500/50">Terms of Operation</Link> and data <Link to="/privacy" className="text-white underline underline-offset-4 decoration-indigo-500/50">Safety Protocol</Link>.
                   </p>
                   <ErrorMsg message={errors.tos_accepted?.message} />
                </div>
              </div>

              <div className="space-y-4 pt-4">
                <button 
                  type="submit" 
                  disabled={isLoading}
                  className="group relative w-full h-16 overflow-hidden rounded-[24px] bg-white text-black transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50"
                >
                  <div className="absolute inset-0 bg-black translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                  <span className="relative z-10 text-[11px] font-black uppercase tracking-[0.4em] group-hover:text-white transition-colors flex items-center justify-center gap-4 italic">
                    {isLoading ? <Loader2 className="animate-spin" size={20} /> : <>Initialize Identity <ArrowRight size={20} className="group-hover:translate-x-2 transition-transform" /></>}
                  </span>
                </button>
                
                <p className="text-[10px] text-center text-gray-700 font-black uppercase tracking-[0.3em]">
                  Secure Transmission Channel • <span className="text-indigo-500/50">Cypher_Registry_v2.4.0</span>
                </p>
              </div>
            </div>
          </form>

          {/* Explore Footer */}
          <div className="pt-10 border-t border-white/5 text-center">
             <p className="text-[11px] font-black text-gray-600 uppercase tracking-widest italic mb-4">Unsure about your tactical role?</p>
             <Link to="/explore" className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-white/5 border border-white/5 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">
               Deep Dive Info <ArrowRight size={14} />
             </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
