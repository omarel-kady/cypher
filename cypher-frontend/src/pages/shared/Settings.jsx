import { useEffect, useRef, useState } from 'react';
import { authApi, usersApi, orgsApi } from '../../api';
import CountryDropdown from '../../components/CountryDropdown';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, CheckCircle, QrCode, Phone, ShieldOff, MessageCircle, ShieldCheck, Clock, XCircle, ScanFace, Plus, Trash2, X, Pencil, FileText, ExternalLink, Moon, Sun, Monitor, Check, RefreshCcw, Users, Lock, Building2, ChevronDown } from 'lucide-react';
import { toast } from 'react-toastify';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import KYCWizard from '../../components/kyc/KYCWizard';
import OrgDocumentsSection from '../../components/kyc/OrgDocumentsSection';
import { kycApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState, ErrorMsg } from '../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Cpu, Award } from 'lucide-react';

// ── Schemas ──────────────────────────────────────────────────────────────────
const profileSchema = z.object({
    full_name: z.string().min(1, 'Name is required'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    bio: z.string().optional(),
    notification_preference: z.enum(['EMAIL', 'SMS', 'BOTH', 'NONE']).optional(),
});

const passwordSchema = z.object({
    current_password: z.string().min(1, 'Current password is required'),
    new_password: z.string()
        .min(10, 'Password must be at least 10 characters')
        .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
        .regex(/[a-z]/, 'Must contain at least one lowercase letter')
        .regex(/[0-9]/, 'Must contain at least one number'),
    confirm_password: z.string(),
}).refine((d) => d.new_password === d.confirm_password, {
    message: "Passwords don't match",
    path: ['confirm_password'],
});

const mfaConfirmSchema = z.object({
    otp_code: z.string().length(6, 'OTP must be 6 digits'),
});

const SKILLS_INTERESTS_SUB_TABS = ['General', 'Experience', 'Certifications'];
const HACKING_ACTIVITY_OPTIONS = ['Full-time', 'Part-time', 'Occasionally'];
const EXPERIENCE_LEVEL_OPTIONS = ['Novice', 'Starter', 'Advanced', 'Expert', 'Legend'];
const OPPORTUNITY_TYPE_OPTIONS = [
    'Capture the Flag (CTF)',
    'Vulnerability Disclosure Program (VDP)',
    'Bug Bounty Programs (BBP)',
    'Challenge',
    'Pentest',
    'Code Audit',
    'Reconnaissance',
];
const GENERAL_SKILL_OPTIONS = [
    'Web Security',
    'API Security',
    'Mobile Security',
    'Network Security',
    'Cloud Security',
    'Cryptography',
    'Pentesting',
    'Reverse Engineering',
    'Reconnaissance',
    'Code Audit',
    'Smart Contracts',
    'AI Security',
];
const TECHNOLOGY_SKILL_OPTIONS = [
    'HTML',
    'JavaScript',
    'React',
    'Angular',
    'Vue',
    'PHP',
    'Laravel',
    'Node.js',
    'Django',
    'ASP.NET',
    'REST API',
    'GraphQL',
    'Android',
    'iOS',
    'APK',
    'IPA',
    'C',
    'C++',
    'Assembly',
    'Reverse Engineering',
    'AWS',
    'Azure',
    'GCP',
    'Docker',
    'Kubernetes',
    'Web Security',
    'Network Security',
    'Cryptography',
    'Pentesting',
    'Smart Contracts',
    'Solidity',
    'AI Models',
    'Machine Learning',
];
const PROFICIENCY_OPTIONS = ['Beginner', 'Novice', 'Intermediate', 'Expert'];
const ASSET_TYPE_OPTIONS = [
    'Web Application',
    'Mobile Application',
    'API',
    'Source Code',
    'Executable',
    'IoT Device',
    'Smart Contract',
    'AI Model',
    'AWS Account',
    'Azure Account',
    'Windows Application',
    'Linux System',
    'Wildcard',
    'Domain',
    'URL',
    'IP Address',
    'CIDR',
    'iOS: App Store',
    'iOS: Testflight',
    'iOS: .ipa',
    'Android: Play Store',
    'Android: .apk',
    'Windows: Microsoft Store',
    'Source code',
    'Hardware/IoT',
    'Smart contract',
];
const VULNERABILITY_TYPE_OPTIONS = [
    'XSS',
    'SQL Injection',
    'CSRF',
    'SSRF',
    'RCE',
    'File Inclusion',
    'IDOR',
    'Privilege Escalation',
    'Broken Auth',
    'Race Condition',
    'Deserialization',
    'Buffer Overflow',
    'Misconfigured S3',
    'IAM Issues',
    'Reentrancy',
    'Integer Overflow',
];
const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
const DEFAULT_CERTIFICATION_FORM = {
    name: '',
    organization: '',
    issueDate: '',
    expirationDate: '',
    certificationId: '',
    certificationUrl: '',
    fileUrl: '',
};
const DEFAULT_SKILLS_INTERESTS_STATE = {
    general: {
        hackingActivityFrequency: '',
        experienceLevel: '',
        opportunityTypes: [],
        skills: [],
        bio: '',
        openToCollaboration: null,
    },
    experience: {
        technologySkills: [],
        assetTypes: [],
        vulnerabilityTypes: [],
    },
    certifications: [],
};

function mergeSkillsInterestsState(rawState = {}) {
    return {
        general: {
            ...DEFAULT_SKILLS_INTERESTS_STATE.general,
            ...(rawState.general || {}),
            opportunityTypes: Array.isArray(rawState.general?.opportunityTypes) ? rawState.general.opportunityTypes : [],
            skills: Array.isArray(rawState.general?.skills) ? rawState.general.skills : [],
            openToCollaboration: rawState.general?.openToCollaboration ?? null,
        },
        experience: {
            ...DEFAULT_SKILLS_INTERESTS_STATE.experience,
            ...(rawState.experience || {}),
            technologySkills: Array.isArray(rawState.experience?.technologySkills) ? rawState.experience.technologySkills : [],
            assetTypes: Array.isArray(rawState.experience?.assetTypes) ? rawState.experience.assetTypes : [],
            vulnerabilityTypes: Array.isArray(rawState.experience?.vulnerabilityTypes) ? rawState.experience.vulnerabilityTypes : [],
        },
        certifications: Array.isArray(rawState.certifications)
            ? rawState.certifications.map((c) => ({ fileUrl: '', ...c }))
            : [],
    };
}

function formatMonthYear(value) {
    if (!value) return '-';

    const [year, month] = value.split('-');
    const monthName = MONTH_NAMES[Number(month) - 1];
    return monthName && year ? `${monthName} ${year}` : value;
}

// ── Privacy Toggles (Researcher only) ────────────────────────────────────────
function PrivacyToggles({ user }) {
    const { setUser } = useAuthStore();
    const [profilePublic, setProfilePublic] = useState(user?.researcher?.profile_is_public ?? false);
    const [hofOptIn, setHofOptIn] = useState(user?.researcher?.hall_of_fame_opt_in ?? true);

    const handleToggle = async (field, value) => {
        try {
            const payload = {};
            if (field === 'profile_is_public') { setProfilePublic(value); payload.profile_is_public = value; }
            if (field === 'hall_of_fame_opt_in') { setHofOptIn(value); payload.hall_of_fame_opt_in = value; }
            await usersApi.updateSettings(payload);
            toast.success('Privacy settings updated');
        } catch { toast.error('Failed to update settings'); }
    };

    return (
        <div className="space-y-2">
            <label className="block text-xs text-gray-500 ml-1">Privacy</label>
            <div className="space-y-2">
                {[
                    { field: 'profile_is_public', label: 'Public Profile', desc: 'Allow anyone to view your researcher profile page', value: profilePublic },
                    { field: 'hall_of_fame_opt_in', label: 'Hall of Fame', desc: 'Appear in program Hall of Fame when you find bugs', value: hofOptIn },
                ].map(({ field, label, desc, value }) => (
                    <div key={field} className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                        <div>
                            <div className="text-sm font-semibold text-white">{label}</div>
                            <div className="text-xs text-zinc-500 mt-0.5">{desc}</div>
                        </div>
                        <button
                            type="button"
                            onClick={() => handleToggle(field, !value)}
                            className={`relative w-12 h-6 rounded-full border transition-all ${value ? 'bg-indigo-600 border-indigo-500' : 'bg-white/10 border-white/10'}`}
                        >
                            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${value ? 'left-6' : 'left-0.5'}`} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── Phone field with masked display + edit + SMS verify ───────────────────────
function PhoneField({ user }) {
    const { setUser } = useAuthStore();

    // mode: 'view' | 'edit' | 'verify'
    const [mode, setMode] = useState('view');
    const [country, setCountry] = useState(COUNTRIES[0]);
    const [phoneDigits, setPhoneDigits] = useState([]);
    const [countrySearch, setCountrySearch] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);
    const [saving, setSaving] = useState(false);
    const [sending, setSending] = useState(false);
    const [checking, setChecking] = useState(false);
    const [otp, setOtp] = useState('');
    const [codeSent, setCodeSent] = useState(false);
    const isSendingRef = useRef(false);
    const dropdownRef = useRef(null);

    const phone = user?.phone_number;
    const verified = user?.phone_verified;

    // Mask: show only last 3 digits, rest as *
    const maskedPhone = phone
        ? phone.slice(0, -3).replace(/\d/g, '*') + phone.slice(-3)
        : '';

    useEffect(() => {
        const h = (e) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowDropdown(false); };
        document.addEventListener('mousedown', h);
        return () => document.removeEventListener('mousedown', h);
    }, []);

    useEffect(() => {
        return () => { import('../../utils/phoneAuth').then(m => m.destroyRecaptcha()).catch(() => {}); };
    }, []);

    const filteredCountries = COUNTRIES.filter(c =>
        c.name.toLowerCase().includes(countrySearch.toLowerCase()) || c.dial.includes(countrySearch)
    );

    const fullNumber = country.dial + phoneDigits.join('');

    const saveNumber = async () => {
        if (!validatePhone(country.dial, phoneDigits, country.digits)) {
            toast.error(`Enter all ${country.digits} digits for ${country.name}`);
            return;
        }
        try {
            setSaving(true);
            const res = await usersApi.updateMe({ phone_number: fullNumber });
            if (res.data?.user) setUser(res.data.user);
            setMode('verify');
            setCodeSent(false);
            setOtp('');
            toast.success('Phone saved — verify it now via SMS.');
        } catch (err) {
            toast.error(err.userMessage || 'Failed to save phone number');
        } finally {
            setSaving(false);
        }
    };

    const sendCode = async () => {
        if (isSendingRef.current) return;
        try {
            setSending(true);
            isSendingRef.current = true;
            const { sendPhoneOTP } = await import('../../utils/phoneAuth');
            await sendPhoneOTP(phone || fullNumber);
            setCodeSent(true);
            toast.info('Verification code sent via SMS');
        } catch (err) {
            toast.error(err.message || 'Failed to send code');
        } finally {
            setSending(false);
            isSendingRef.current = false;
        }
    };

    const checkCode = async () => {
        if (otp.length !== 6) { toast.error('Enter the 6-digit code'); return; }
        try {
            setChecking(true);
            const { confirmPhoneOTP } = await import('../../utils/phoneAuth');
            const firebaseToken = await confirmPhoneOTP(otp);
            await authApi.phoneVerifyCheck(firebaseToken);
            const res = await usersApi.getMe();
            setUser(res.data);
            setMode('view');
            setOtp('');
            toast.success('Phone number verified!');
        } catch (err) {
            toast.error(err.message || err.userMessage || 'Invalid or expired code');
        } finally {
            setChecking(false);
        }
    };

    // ── VIEW mode ──
    if (mode === 'view') {
        return (
            <div className="space-y-1.5">
                <label className="block text-xs text-gray-500 ml-1">Phone number</label>
                {phone ? (
                    <div className={`input w-full flex items-center justify-between gap-2 ${verified ? '' : 'border-amber-500/30'}`}>
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-sm text-white truncate">
                                {verified ? maskedPhone : phone}
                            </span>
                            {verified
                                ? <span className="text-[10px] font-semibold text-emerald-400 shrink-0">✓ Verified</span>
                                : <span className="text-[10px] font-semibold text-amber-400 shrink-0">Not verified</span>
                            }
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            {!verified && (
                                <button type="button" onClick={() => setMode('verify')}
                                    className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
                                    Verify
                                </button>
                            )}
                            <button type="button" onClick={() => { setMode('edit'); setPhoneDigits([]); }}
                                className="text-[11px] text-gray-500 hover:text-gray-300 font-semibold transition-colors flex items-center gap-1">
                                <Pencil size={10} /> Edit
                            </button>
                        </div>
                    </div>
                ) : (
                    <button type="button" onClick={() => setMode('edit')}
                        className="input w-full text-left text-gray-500 hover:text-gray-300 transition-colors text-sm">
                        + Add phone number
                    </button>
                )}
            </div>
        );
    }

    // ── EDIT mode ──
    if (mode === 'edit') {
        return (
            <div className="space-y-1.5">
                <label className="block text-xs text-gray-500 ml-1">Phone number</label>
                <div className="space-y-3 p-3 bg-white/[0.02] border border-white/5 rounded-xl">
                    {/* Country picker */}
                    <div className="relative" ref={dropdownRef}>
                        <button type="button" onClick={() => setShowDropdown(v => !v)}
                            className="input flex items-center gap-2 w-full pr-2 text-sm">
                            <img src={`https://flagcdn.com/w20/${country.code.toLowerCase()}.png`} alt={country.name} className="w-5 h-3.5 object-cover rounded-sm shrink-0" />
                            <span className="flex-1 text-left text-white">{country.name}</span>
                            <span className="text-gray-400">{country.dial}</span>
                            <ChevronDown size={13} className="text-gray-500 ml-1" />
                        </button>
                        {showDropdown && (
                            <div className="absolute z-50 top-full mt-1 w-full bg-[#111214] border border-white/10 rounded-xl shadow-xl overflow-hidden">
                                <div className="p-2 border-b border-white/5">
                                    <input autoFocus type="text" placeholder="Search country..."
                                        value={countrySearch} onChange={e => setCountrySearch(e.target.value)}
                                        className="w-full bg-white/5 text-white text-xs px-3 py-1.5 rounded-lg border border-white/10 outline-none" />
                                </div>
                                <div className="max-h-44 overflow-y-auto">
                                    {filteredCountries.map(c => (
                                        <button key={c.code} type="button"
                                            onClick={() => { setCountry(c); setPhoneDigits([]); setShowDropdown(false); setCountrySearch(''); }}
                                            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/5 text-left text-xs">
                                            <img src={`https://flagcdn.com/w20/${c.code.toLowerCase()}.png`} alt={c.name} className="w-5 h-3.5 object-cover rounded-sm shrink-0" />
                                            <span className="text-white flex-1">{c.name}</span>
                                            <span className="text-gray-500">{c.dial}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                    {/* Digit boxes */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-gray-400 bg-white/5 px-2 py-1 rounded">{country.dial}</span>
                        <PhoneDigitInput count={country.digits} value={phoneDigits} onChange={setPhoneDigits} />
                    </div>
                    <p className="text-[11px] text-gray-600">{phoneDigits.filter(Boolean).length} / {country.digits} digits</p>
                    <div className="flex gap-2">
                        <button type="button" onClick={saveNumber}
                            disabled={saving || phoneDigits.filter(Boolean).length !== country.digits}
                            className="btn btn-primary text-xs flex items-center gap-2 disabled:opacity-40">
                            {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                            Save & Verify
                        </button>
                        <button type="button" onClick={() => setMode('view')}
                            className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ── VERIFY mode ──
    return (
        <div className="space-y-1.5">
            <label className="block text-xs text-gray-500 ml-1">Phone number — verify via SMS</label>
            <div className="space-y-3 p-3 bg-white/[0.02] border border-indigo-500/20 rounded-xl">
                <p className="text-xs text-gray-400">
                    We'll send a 6-digit code to <span className="text-white font-mono">{phone}</span>.
                </p>
                {!codeSent ? (
                    <button type="button" onClick={sendCode} disabled={sending}
                        className="btn btn-primary text-xs flex items-center gap-2">
                        {sending ? <Loader2 size={12} className="animate-spin" /> : <Phone size={12} />}
                        Send SMS code
                    </button>
                ) : (
                    <div className="space-y-3">
                        <OtpBoxInput value={otp} onChange={setOtp} />
                        <div className="flex items-center gap-3">
                            <button type="button" onClick={checkCode} disabled={checking || otp.length !== 6}
                                className="btn btn-primary text-xs flex items-center gap-2 disabled:opacity-40">
                                {checking ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                                Confirm code
                            </button>
                            <button type="button" onClick={sendCode} disabled={sending}
                                className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
                                Resend
                            </button>
                        </div>
                    </div>
                )}
                <button type="button" onClick={() => setMode('view')}
                    className="text-[11px] text-gray-600 hover:text-gray-400 transition-colors">
                    Cancel
                </button>
            </div>
        </div>
    );
}

// ── Section: Profile ──────────────────────────────────────────────────────────
function ProfileSection({ user }) {
    const { setUser } = useAuthStore();
    const avatarRef = useRef(null);
    const [avatarUrl, setAvatarUrl] = useState(user?.researcher?.profile_pic_url || null);

    const { register, handleSubmit, formState: { errors }, getValues, setValue, watch } = useForm({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            full_name: user?.full_name || '',
            username: user?.username || '',
            bio: user?.researcher?.bio || '',
            notification_preference: user?.notification_preference || 'EMAIL',
        },
    });

    const mutation = useMutation({
        mutationFn: (data) => usersApi.updateMe(data),
        onSuccess: (res) => {
            if (res.data?.user) {
                setUser(res.data.user);
            }
            toast.success(res.data?.message || 'Protocol parameters updated');
        },
        onError: (err) => toast.error(err.userMessage || 'Synchronization failed'),
    });

    const avatarMutation = useMutation({
        mutationFn: (file) => usersApi.uploadProfilePicture(file),
        onSuccess: (res) => {
            setAvatarUrl(res.data.profile_pic_url);
            toast.success('Visual identity updated');
        },
        onError: (err) => toast.error(err.userMessage || 'Upload failed'),
    });

    const initials = (user?.full_name || user?.username || '?')
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    return (
        <PremiumCard title="Profile" icon={Users}>
            <div className="space-y-6">
                {/* Avatar row */}
                <div className="flex items-center gap-4">
                    <button
                        type="button"
                        onClick={() => avatarRef.current?.click()}
                        className="relative h-16 w-16 rounded-2xl overflow-hidden bg-indigo-600 flex items-center justify-center text-white font-semibold text-lg shrink-0 hover:scale-105 transition-all focus:outline-none"
                    >
                        {avatarUrl ? <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" /> : initials}
                        {avatarMutation.isPending && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                <Loader2 className="animate-spin h-5 w-5 text-white" />
                            </div>
                        )}
                        <div className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Pencil size={14} className="text-white" />
                        </div>
                    </button>
                    <input ref={avatarRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) avatarMutation.mutate(f); e.target.value = ''; }} />
                    <div>
                        <p className="text-sm font-semibold text-white">{user?.username || '—'}</p>
                        <p className="text-xs text-gray-500 mt-0.5">Click avatar to change · JPEG, PNG or WebP</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs text-gray-500 ml-1">Full name</label>
                            <input {...register('full_name')} className={`input w-full ${errors.full_name ? 'border-red-500/50' : ''}`} placeholder="Your name" />
                            <ErrorMsg message={errors.full_name?.message} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs text-gray-500 ml-1">Username</label>
                            <input {...register('username')} className={`input w-full ${errors.username ? 'border-red-500/50' : ''}`} placeholder="username" />
                            <ErrorMsg message={errors.username?.message} />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs text-gray-500 ml-1">Email</label>
                        <input value={user?.email || ''} disabled className="input w-full opacity-50 cursor-not-allowed" />
                    </div>

                    <PhoneField user={user} />

                    {user?.user_type === 'RESEARCHER' && (
                        <div className="space-y-1.5">
                            <label className="block text-xs text-gray-500 ml-1">Bio</label>
                            <textarea {...register('bio')} rows={3} className="input w-full resize-none" placeholder="Short description about yourself..." />
                        </div>
                    )}

                    {user?.user_type === 'RESEARCHER' && <PrivacyToggles user={user} />}

                    <div className="space-y-1.5">
                        <label className="block text-xs text-gray-500 ml-1">Notification preference</label>
                        <div className="flex gap-2 flex-wrap">
                            {['EMAIL', 'SMS', 'BOTH', 'NONE'].map((opt) => {
                                const watched = watch('notification_preference');
                                return (
                                    <button
                                        key={opt}
                                        type="button"
                                        onClick={() => {
                                            setValue('notification_preference', opt, { shouldDirty: true });
                                            mutation.mutate({ ...getValues(), notification_preference: opt });
                                        }}
                                        className={`px-4 py-2 rounded-lg border text-xs font-semibold transition-all ${watched === opt ? 'bg-indigo-600/30 border-indigo-500/50 text-indigo-300' : 'bg-white/[0.02] border-white/5 text-gray-500 hover:text-gray-300 hover:border-white/15'}`}
                                    >
                                        {opt}
                                    </button>
                                );
                            })}
                        </div>
                        <input type="hidden" {...register('notification_preference')} />
                    </div>

                    <button type="submit" disabled={mutation.isPending} className="btn btn-primary flex items-center gap-2 text-xs">
                        {mutation.isPending ? <Loader2 className="animate-spin" size={13} /> : <Check size={13} />}
                        Save Changes
                    </button>
                </form>
            </div>
        </PremiumCard>
    );
}

// ── Country list ──────────────────────────────────────────────────────────────
const COUNTRIES = [
    { code: 'EG', name: 'Egypt',           dial: '+20',  flag: '🇪🇬', digits: 10 },
    { code: 'SA', name: 'Saudi Arabia',   dial: '+966', flag: '🇸🇦', digits: 9  },
    { code: 'AE', name: 'UAE',            dial: '+971', flag: '🇦🇪', digits: 9  },
    { code: 'US', name: 'United States',  dial: '+1',   flag: '🇺🇸', digits: 10 },
    { code: 'GB', name: 'United Kingdom', dial: '+44',  flag: '🇬🇧', digits: 10 },
    { code: 'DE', name: 'Germany',        dial: '+49',  flag: '🇩🇪', digits: 10 },
    { code: 'FR', name: 'France',         dial: '+33',  flag: '🇫🇷', digits: 9  },
    { code: 'TR', name: 'Turkey',         dial: '+90',  flag: '🇹🇷', digits: 10 },
    { code: 'JO', name: 'Jordan',         dial: '+962', flag: '🇯🇴', digits: 9  },
    { code: 'KW', name: 'Kuwait',         dial: '+965', flag: '🇰🇼', digits: 8  },
    { code: 'QA', name: 'Qatar',          dial: '+974', flag: '🇶🇦', digits: 8  },
    { code: 'BH', name: 'Bahrain',        dial: '+973', flag: '🇧🇭', digits: 8  },
    { code: 'OM', name: 'Oman',           dial: '+968', flag: '🇴🇲', digits: 8  },
    { code: 'LB', name: 'Lebanon',        dial: '+961', flag: '🇱🇧', digits: 8  },
    { code: 'IQ', name: 'Iraq',           dial: '+964', flag: '🇮🇶', digits: 10 },
    { code: 'MA', name: 'Morocco',        dial: '+212', flag: '🇲🇦', digits: 9  },
    { code: 'TN', name: 'Tunisia',        dial: '+216', flag: '🇹🇳', digits: 8  },
    { code: 'DZ', name: 'Algeria',        dial: '+213', flag: '🇩🇿', digits: 9  },
    { code: 'LY', name: 'Libya',          dial: '+218', flag: '🇱🇾', digits: 9  },
    { code: 'SD', name: 'Sudan',          dial: '+249', flag: '🇸🇩', digits: 9  },
    { code: 'IN', name: 'India',          dial: '+91',  flag: '🇮🇳', digits: 10 },
    { code: 'PK', name: 'Pakistan',       dial: '+92',  flag: '🇵🇰', digits: 10 },
    { code: 'NG', name: 'Nigeria',        dial: '+234', flag: '🇳🇬', digits: 10 },
    { code: 'ZA', name: 'South Africa',   dial: '+27',  flag: '🇿🇦', digits: 9  },
    { code: 'KE', name: 'Kenya',          dial: '+254', flag: '🇰🇪', digits: 9  },
    { code: 'CA', name: 'Canada',         dial: '+1',   flag: '🇨🇦', digits: 10 },
    { code: 'AU', name: 'Australia',      dial: '+61',  flag: '🇦🇺', digits: 9  },
    { code: 'NL', name: 'Netherlands',    dial: '+31',  flag: '🇳🇱', digits: 9  },
    { code: 'IT', name: 'Italy',          dial: '+39',  flag: '🇮🇹', digits: 10 },
    { code: 'ES', name: 'Spain',          dial: '+34',  flag: '🇪🇸', digits: 9  },
    { code: 'RU', name: 'Russia',         dial: '+7',   flag: '🇷🇺', digits: 10 },
    { code: 'BR', name: 'Brazil',         dial: '+55',  flag: '🇧🇷', digits: 11 },
    { code: 'MX', name: 'Mexico',         dial: '+52',  flag: '🇲🇽', digits: 10 },
    { code: 'PL', name: 'Poland',         dial: '+48',  flag: '🇵🇱', digits: 9  },
    { code: 'SE', name: 'Sweden',         dial: '+46',  flag: '🇸🇪', digits: 9  },
    { code: 'NO', name: 'Norway',         dial: '+47',  flag: '🇳🇴', digits: 8  },
    { code: 'CH', name: 'Switzerland',    dial: '+41',  flag: '🇨🇭', digits: 9  },
    { code: 'SG', name: 'Singapore',      dial: '+65',  flag: '🇸🇬', digits: 8  },
    { code: 'MY', name: 'Malaysia',       dial: '+60',  flag: '🇲🇾', digits: 9  },
    { code: 'ID', name: 'Indonesia',      dial: '+62',  flag: '🇮🇩', digits: 10 },
    { code: 'PH', name: 'Philippines',    dial: '+63',  flag: '🇵🇭', digits: 10 },
    { code: 'BD', name: 'Bangladesh',     dial: '+880', flag: '🇧🇩', digits: 10 },
    { code: 'UA', name: 'Ukraine',        dial: '+380', flag: '🇺🇦', digits: 9  },
    { code: 'GH', name: 'Ghana',          dial: '+233', flag: '🇬🇭', digits: 9  },
    { code: 'ET', name: 'Ethiopia',       dial: '+251', flag: '🇪🇹', digits: 9  },
];

function validatePhone(dialCode, digits, requiredDigits) {
    if (digits.filter(Boolean).length !== requiredDigits) return false;
    const full = dialCode.replace('+', '') + digits.join('');
    return full.length >= 7 && full.length <= 15;
}

// ── Digit-box phone input ─────────────────────────────────────────────────────
function PhoneDigitInput({ count, value, onChange }) {
    const inputRefs = useRef([]);
    const handleKey = (e, idx) => {
        if (e.key === 'Backspace') {
            e.preventDefault();
            const next = [...value];
            if (next[idx]) { next[idx] = ''; onChange(next); }
            else if (idx > 0) { next[idx - 1] = ''; onChange(next); inputRefs.current[idx - 1]?.focus(); }
        } else if (e.key === 'ArrowLeft' && idx > 0) { inputRefs.current[idx - 1]?.focus(); }
        else if (e.key === 'ArrowRight' && idx < count - 1) { inputRefs.current[idx + 1]?.focus(); }
    };
    const handleChange = (e, idx) => {
        const raw = e.target.value.replace(/\D/g, '');
        if (!raw) return;
        if (raw.length > 1) {
            const next = [...value]; let pos = idx;
            for (let i = 0; i < raw.length && pos < count; i++, pos++) next[pos] = raw[i];
            onChange(next); inputRefs.current[Math.min(idx + raw.length, count - 1)]?.focus(); return;
        }
        const next = [...value]; next[idx] = raw; onChange(next);
        if (idx < count - 1) inputRefs.current[idx + 1]?.focus();
    };
    return (
        <div className="flex gap-1.5 flex-wrap">
            {Array.from({ length: count }).map((_, idx) => (
                <input key={idx} ref={el => inputRefs.current[idx] = el}
                    type="text" inputMode="numeric" maxLength={1}
                    value={value[idx] || ''}
                    onChange={e => handleChange(e, idx)} onKeyDown={e => handleKey(e, idx)}
                    onFocus={e => { e.target.style.backgroundColor = '#28282c'; e.target.select(); }}
                    onBlur={e => { e.target.style.backgroundColor = '#28282c'; }}
                    style={{ backgroundColor: '#28282c', color: '#fff' }}
                    className={['w-9 h-10 text-center font-mono text-base rounded-lg border outline-none transition-all',
                        value[idx] ? 'border-indigo-500 shadow-[0_0_0_2px_rgba(99,102,241,0.3)]'
                                   : 'border-white/10 focus:border-indigo-500 focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)]'].join(' ')}
                />
            ))}
        </div>
    );
}

// ── OTP 6-box input ───────────────────────────────────────────────────────────
function OtpBoxInput({ value, onChange }) {
    const inputRefs = useRef([]);
    const handleKey = (e, idx) => {
        if (e.key === 'Backspace') {
            e.preventDefault();
            const arr = value.split('');
            if (arr[idx]) { arr[idx] = ''; onChange(arr.join('')); }
            else if (idx > 0) { arr[idx - 1] = ''; onChange(arr.join('')); inputRefs.current[idx - 1]?.focus(); }
        } else if (e.key === 'ArrowLeft' && idx > 0) { inputRefs.current[idx - 1]?.focus(); }
        else if (e.key === 'ArrowRight' && idx < 5) { inputRefs.current[idx + 1]?.focus(); }
    };
    const handleChange = (e, idx) => {
        const raw = e.target.value.replace(/\D/g, '');
        if (!raw) return;
        if (raw.length > 1) {
            const next = value.split(''); let pos = idx;
            for (let i = 0; i < raw.length && pos < 6; i++, pos++) next[pos] = raw[i];
            onChange(next.join('')); inputRefs.current[Math.min(idx + raw.length, 5)]?.focus(); return;
        }
        const next = value.split(''); next[idx] = raw; onChange(next.join(''));
        if (idx < 5) inputRefs.current[idx + 1]?.focus();
    };
    return (
        <div className="flex gap-2">
            {Array.from({ length: 6 }).map((_, idx) => (
                <input key={idx} ref={el => inputRefs.current[idx] = el}
                    type="text" inputMode="numeric" maxLength={1}
                    value={value[idx] || ''}
                    onChange={e => handleChange(e, idx)} onKeyDown={e => handleKey(e, idx)}
                    onFocus={e => { e.target.style.backgroundColor = '#28282c'; e.target.select(); }}
                    onBlur={e => { e.target.style.backgroundColor = '#28282c'; }}
                    style={{ backgroundColor: '#28282c', color: 'var(--text)' }}
                    className={['w-10 h-12 text-center font-mono text-lg rounded-xl border outline-none transition-all',
                        value[idx] ? 'border-indigo-500 shadow-[0_0_0_2px_rgba(99,102,241,0.4)]'
                                   : 'border-[var(--border)] focus:border-indigo-400 focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)]'].join(' ')}
                />
            ))}
        </div>
    );
}

// ── Phone Verification Sub-component ─────────────────────────────────────────
function PhoneVerificationSection({ user }) {
    const { setUser } = useAuthStore();

    const [editing, setEditing] = useState(!user?.phone_number);
    const [country, setCountry] = useState(COUNTRIES[0]);
    const [phoneDigits, setPhoneDigits] = useState([]);
    const [saving, setSaving] = useState(false);
    const [countrySearch, setCountrySearch] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);

    const [codeSent, setCodeSent] = useState(false);
    const [otp, setOtp] = useState('');
    const [sending, setSending] = useState(false);
    const isSendingRef = useRef(false);
    const [checking, setChecking] = useState(false);
    const [verified, setVerified] = useState(user?.phone_verified || false);

    const dropdownRef = useRef(null);

    useEffect(() => {
        const handler = (e) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowDropdown(false); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    useEffect(() => {
        return () => { import('../../utils/phoneAuth').then(m => m.destroyRecaptcha()).catch(() => {}); };
    }, []);

    const filteredCountries = COUNTRIES.filter(c =>
        c.name.toLowerCase().includes(countrySearch.toLowerCase()) || c.dial.includes(countrySearch)
    );

    const fullNumber = country.dial + phoneDigits.join('');

    const saveNumber = async () => {
        if (!validatePhone(country.dial, phoneDigits, country.digits)) {
            toast.error(`Enter all ${country.digits} digits for ${country.name}`);
            return;
        }
        try {
            setSaving(true);
            const res = await usersApi.updateMe({ phone_number: fullNumber });
            if (res.data?.user) setUser(res.data.user);
            setEditing(false);
            setVerified(false);
            setCodeSent(false);
            setOtp('');
            toast.success('Phone number saved. Now verify it below.');
        } catch (err) {
            toast.error(err.userMessage || 'Failed to save phone number');
        } finally {
            setSaving(false);
        }
    };

    const sendCode = async () => {
        if (isSendingRef.current) return;
        const phone = user?.phone_number || fullNumber;
        try {
            setSending(true);
            isSendingRef.current = true;
            const { sendPhoneOTP } = await import('../../utils/phoneAuth');
            await sendPhoneOTP(phone);
            setCodeSent(true);
            toast.info('Verification code sent via SMS');
        } catch (err) {
            toast.error(err.message || 'Failed to send code');
        } finally {
            setSending(false);
            isSendingRef.current = false;
        }
    };

    const checkCode = async () => {
        if (otp.length !== 6) { toast.error('Enter the 6-digit code'); return; }
        try {
            setChecking(true);
            const { confirmPhoneOTP } = await import('../../utils/phoneAuth');
            const firebaseToken = await confirmPhoneOTP(otp);
            await authApi.phoneVerifyCheck(firebaseToken);
            setVerified(true);
            setCodeSent(false);
            setOtp('');
            const { usersApi: api } = await import('../../api');
            const res = await api.getMe();
            setUser(res.data);
            toast.success('Phone number verified!');
        } catch (err) {
            toast.error(err.message || err.userMessage || 'Invalid or expired code');
        } finally {
            setChecking(false);
        }
    };

    return (
        <div className="card p-6 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Phone className="h-5 w-5 text-indigo-400" />
                    Phone Number
                </h3>
                {verified && !editing && (
                    <span className="flex items-center gap-1 text-green-400 text-sm font-medium">
                        <CheckCircle className="h-4 w-4" /> Verified
                    </span>
                )}
            </div>

            {/* Current number display */}
            {user?.phone_number && !editing && (
                <div className="flex items-center justify-between bg-gray-800/50 rounded-lg px-4 py-3">
                    <div>
                        <p className="text-white font-medium">{user.phone_number}</p>
                        {!verified && (
                            <p className="text-xs text-amber-400 mt-0.5">Not verified — verify to use for 2FA</p>
                        )}
                    </div>
                    <button
                        onClick={() => { setEditing(true); setCodeSent(false); setOtp(''); setPhoneDigits([]); }}
                        className="text-xs text-indigo-400 hover:text-indigo-300"
                    >
                        Change
                    </button>
                </div>
            )}

            {/* Number entry / editing */}
            {editing && (
                <div className="space-y-4">
                    <p className="text-sm text-gray-400">Select your country, then enter your number digit by digit.</p>

                    {/* Country dropdown */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            type="button"
                            onClick={() => setShowDropdown(v => !v)}
                            className="input flex items-center gap-2 w-full sm:w-auto sm:min-w-[220px] pr-2"
                        >
                            <img src={`https://flagcdn.com/w20/${country.code.toLowerCase()}.png`} alt={country.name} className="w-5 h-3.5 object-cover rounded-sm flex-shrink-0" />
                            <span className="text-white flex-1 text-left">{country.name}</span>
                            <span className="text-gray-400 text-sm">{country.dial}</span>
                            <span className="ml-2 text-gray-500">▾</span>
                        </button>
                        {showDropdown && (
                            <div className="absolute z-50 top-full mt-1 w-72 bg-gray-900 border border-gray-700 rounded-lg shadow-xl overflow-hidden">
                                <div className="p-2 border-b border-gray-700">
                                    <input
                                        autoFocus
                                        type="text"
                                        placeholder="Search country..."
                                        value={countrySearch}
                                        onChange={e => setCountrySearch(e.target.value)}
                                        className="w-full bg-gray-800 text-white text-sm px-3 py-1.5 rounded border border-gray-600 outline-none"
                                    />
                                </div>
                                <div className="max-h-52 overflow-y-auto">
                                    {filteredCountries.map(c => (
                                        <button
                                            key={c.code}
                                            type="button"
                                            onClick={() => { setCountry(c); setPhoneDigits([]); setShowDropdown(false); setCountrySearch(''); }}
                                            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-800 text-left text-sm"
                                        >
                                            <img src={`https://flagcdn.com/w20/${c.code.toLowerCase()}.png`} alt={c.name} className="w-5 h-3.5 object-cover rounded-sm flex-shrink-0" />
                                            <span className="text-white flex-1">{c.name}</span>
                                            <span className="text-gray-500">{c.dial}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Digit boxes */}
                    <div className="space-y-2">
                        <div className="flex items-center gap-3 flex-wrap">
                            <span className="text-gray-400 text-sm font-mono bg-gray-800 px-2 py-1 rounded">{country.dial}</span>
                            <PhoneDigitInput count={country.digits} value={phoneDigits} onChange={setPhoneDigits} />
                        </div>
                        <p className="text-xs text-gray-500">
                            {phoneDigits.filter(Boolean).length} / {country.digits} digits entered
                        </p>
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={saveNumber}
                            disabled={saving || phoneDigits.filter(Boolean).length !== country.digits}
                            className="btn-primary px-4 py-2 flex items-center gap-2 text-sm"
                        >
                            {saving && <Loader2 className="animate-spin h-4 w-4" />}
                            Save number
                        </button>
                        {user?.phone_number && (
                            <button
                                type="button"
                                onClick={() => { setEditing(false); setPhoneDigits([]); }}
                                className="px-4 py-2 text-sm text-gray-500 hover:text-gray-300"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* OTP verification */}
            {!editing && user?.phone_number && !verified && (
                <div className="space-y-3 pt-1">
                    {!codeSent ? (
                        <button onClick={sendCode} disabled={sending} className="btn-primary px-4 py-2 flex items-center gap-2 text-sm">
                            {sending ? <Loader2 className="animate-spin h-4 w-4" /> : <Phone className="h-4 w-4" />}
                            Send verification code (SMS)
                        </button>
                    ) : (
                        <div className="space-y-4">
                            <p className="text-sm text-gray-400">
                                Enter the 6-digit code sent to <span className="text-white font-medium">{user.phone_number}</span>
                            </p>
                            <OtpBoxInput value={otp} onChange={setOtp} />
                            <div className="flex gap-3 items-center">
                                <button onClick={checkCode} disabled={checking || otp.length !== 6} className="btn-primary px-4 py-2 flex items-center gap-2 text-sm">
                                    {checking && <Loader2 className="animate-spin h-4 w-4" />}
                                    Verify
                                </button>
                                <button onClick={sendCode} disabled={sending} className="text-sm text-indigo-400 hover:text-indigo-300 disabled:opacity-50">
                                    Resend
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ── Change Password two-step form ─────────────────────────────────────────────
function ChangePasswordForm() {
    const [step, setStep] = useState(1);
    const form = useForm({ resolver: zodResolver(passwordSchema) });

    const mutation = useMutation({
        mutationFn: (data) => authApi.changePassword({ current_password: data.current_password, new_password: data.new_password }),
        onSuccess: () => { toast.success('Password updated'); form.reset(); setStep(1); },
        onError: (err) => toast.error(err.userMessage || 'Failed to update password'),
    });

    const handleVerify = () => {
        const cur = form.getValues('current_password');
        if (!cur) { form.setError('current_password', { message: 'Current password is required' }); return; }
        form.clearErrors('current_password');
        setStep(2);
    };

    return (
        <div className="space-y-4">
            {step === 1 ? (
                <div className="flex items-end gap-3">
                    <div className="flex-1 space-y-1.5">
                        <label className="block text-xs text-gray-500 ml-1">Current password</label>
                        <input
                            type="password"
                            {...form.register('current_password')}
                            className={`input w-full ${form.formState.errors.current_password ? 'border-red-500/50' : ''}`}
                            placeholder="••••••••"
                            onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                        />
                        <ErrorMsg message={form.formState.errors.current_password?.message} />
                    </div>
                    <button type="button" onClick={handleVerify} className="btn btn-primary text-xs flex items-center gap-2 shrink-0">
                        <Check size={13} /> Continue
                    </button>
                </div>
            ) : (
                <form onSubmit={form.handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="block text-xs text-gray-500 ml-1">New password</label>
                            <input type="password" {...form.register('new_password')} className={`input w-full ${form.formState.errors.new_password ? 'border-red-500/50' : ''}`} placeholder="••••••••" autoFocus />
                            <ErrorMsg message={form.formState.errors.new_password?.message} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs text-gray-500 ml-1">Confirm new password</label>
                            <input type="password" {...form.register('confirm_password')} className={`input w-full ${form.formState.errors.confirm_password ? 'border-red-500/50' : ''}`} placeholder="••••••••" />
                            <ErrorMsg message={form.formState.errors.confirm_password?.message} />
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button type="submit" disabled={mutation.isPending} className="btn btn-primary flex items-center gap-2 text-xs">
                            {mutation.isPending ? <Loader2 className="animate-spin" size={13} /> : <RefreshCcw size={13} />}
                            Update Password
                        </button>
                        <button type="button" onClick={() => { setStep(1); form.clearErrors(); }} className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
                            Back
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}

// ── Section: Security ─────────────────────────────────────────────────────────
const MFA_METHODS = [
    { value: 'TOTP',     label: 'Authenticator App', description: 'Google Authenticator, Authy, or similar TOTP apps', icon: 'qr' },
    { value: 'EMAIL',    label: 'Email OTP',          description: 'Receive a one-time code via email', icon: 'mail' },
    { value: 'SMS',      label: 'SMS',                description: 'Receive a one-time code via text message', icon: 'sms' },
    { value: 'FACE_ID',  label: 'Face ID',            description: 'Verify your identity using your camera (requires verified KYC)', icon: 'face' },
];

function SecuritySection({ user }) {
    const { setUser } = useAuthStore();
    const [mfaSetup, setMfaSetup] = useState(null);
    const [mfaEnabled, setMfaEnabled] = useState(user?.mfa_enabled || false);
    const [selectedMethod, setSelectedMethod] = useState('TOTP');

    const mfaForm = useForm({ resolver: zodResolver(mfaConfirmSchema), defaultValues: { otp_code: '' } });

    // On mount: fetch fresh user so mfa_enabled reflects actual DB state
    useEffect(() => {
        usersApi.getMe().then(res => {
            setUser(res.data);
            setMfaEnabled(res.data?.mfa_enabled || false);
        }).catch(() => {});
    }, []);

    const enableTotpMutation = useMutation({
        mutationFn: () => authApi.enableMfa(),
        onSuccess: (res) => setMfaSetup(res.data),
        onError: (err) => toast.error(err.userMessage || 'Failed to start MFA handshake'),
    });

    const refreshUser = async () => {
        try { const res = await usersApi.getMe(); setUser(res.data); setMfaEnabled(res.data?.mfa_enabled || false); } catch {}
    };

    const enableEmailMutation = useMutation({
        mutationFn: () => authApi.enableMfaEmail(),
        onSuccess: async () => { toast.success('Email 2FA enabled'); await refreshUser(); },
        onError: (err) => toast.error(err.userMessage || 'Failed to enable Email 2FA'),
    });

    const enableSmsMutation = useMutation({
        mutationFn: () => authApi.enableMfaSms(),
        onSuccess: async () => { toast.success('SMS 2FA enabled'); await refreshUser(); },
        onError: (err) => toast.error(err.userMessage || err.response?.data?.detail || 'Failed to enable SMS 2FA'),
    });

    const enableFaceMutation = useMutation({
        mutationFn: () => authApi.enableMfaFace(),
        onSuccess: async () => { toast.success('Face ID 2FA enabled'); await refreshUser(); },
        onError: (err) => toast.error(err.userMessage || err.response?.data?.detail || 'Failed to enable Face ID 2FA'),
    });

    const confirmTotpMutation = useMutation({
        mutationFn: (data) => authApi.confirmMfa(data.otp_code),
        onSuccess: async () => { setMfaSetup(null); toast.success('Authenticator app 2FA enabled'); await refreshUser(); },
        onError: (err) => toast.error(err.userMessage || 'Invalid code'),
    });

    const disableMfaMutation = useMutation({
        mutationFn: () => authApi.disableMfa(),
        onSuccess: async () => { setMfaSetup(null); toast.success('Two-factor authentication disabled'); await refreshUser(); },
        onError: (err) => toast.error(err.userMessage || 'Failed to disable 2FA'),
    });

    const handleEnableMfa = () => {
        if (selectedMethod === 'TOTP') enableTotpMutation.mutate();
        else if (selectedMethod === 'EMAIL') enableEmailMutation.mutate();
        else if (selectedMethod === 'SMS') {
            if (!user?.phone_verified) {
                toast.warning('Verify your phone signal first before enabling SMS 2FA');
                return;
            }
            enableSmsMutation.mutate();
        } else if (selectedMethod === 'FACE_ID') {
            if (!user?.is_verified) {
                toast.warning('Identity validation required before enabling Biometric 2FA');
                return;
            }
            enableFaceMutation.mutate();
        }
    };

    const isEnabling =
        enableTotpMutation.isPending || enableEmailMutation.isPending ||
        enableSmsMutation.isPending || enableFaceMutation.isPending;

    return (
        <div className="space-y-6">
            <PremiumCard title="Two-Factor Authentication" icon={ShieldCheck}>
                <div className="space-y-6">
                    {/* Status row */}
                    <div className="flex items-center justify-between px-4 py-3 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${mfaEnabled ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                                <ShieldCheck size={15} />
                            </div>
                            <div>
                                <div className="text-sm font-semibold text-white">Two-Factor Authentication</div>
                                <div className="text-xs text-gray-500">{mfaEnabled ? 'Enabled' : 'Disabled — your account is less secure'}</div>
                            </div>
                        </div>
                        {mfaEnabled && (
                            <button onClick={() => disableMfaMutation.mutate()} disabled={disableMfaMutation.isPending} className="btn btn-danger text-xs px-4 py-1.5">
                                {disableMfaMutation.isPending ? 'Disabling…' : 'Disable'}
                            </button>
                        )}
                    </div>

                    {!mfaEnabled && (
                        <div className="space-y-4">
                            <p className="text-xs text-gray-500">Choose a verification method:</p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {MFA_METHODS.map((method) => {
                                    const Icon = method.value === 'TOTP' ? QrCode : method.value === 'EMAIL' ? MessageCircle : method.value === 'SMS' ? Phone : ScanFace;
                                    const active = selectedMethod === method.value;
                                    const faceIdLocked = method.value === 'FACE_ID' && !user?.is_verified;
                                    const smsLocked    = method.value === 'SMS' && !user?.phone_verified;
                                    const locked = faceIdLocked || smsLocked;
                                    return (
                                        <button
                                            key={method.value}
                                            onClick={() => { setSelectedMethod(method.value); setMfaSetup(null); }}
                                            title={faceIdLocked ? 'KYC required' : smsLocked ? 'Phone verification required' : undefined}
                                            className={`relative p-3 rounded-xl border transition-all text-left flex items-center gap-3 group ${
                                                locked  ? 'opacity-50 bg-white/[0.01] border-white/5 cursor-not-allowed'
                                                : active ? 'bg-indigo-600/20 border-indigo-500/50'
                                                : 'bg-white/[0.02] border-white/5 hover:border-white/15'
                                            }`}
                                        >
                                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 ${active && !locked ? 'bg-indigo-500/30 border-indigo-500/40 text-indigo-300' : 'bg-white/5 border-white/10 text-gray-500'}`}>
                                                <Icon size={13} />
                                            </div>
                                            <div className="min-w-0">
                                                <div className={`text-xs font-semibold truncate ${active && !locked ? 'text-indigo-300' : 'text-gray-400'}`}>{method.label}</div>
                                                {(faceIdLocked || smsLocked) && <div className="text-[10px] text-amber-500">{faceIdLocked ? 'KYC required' : 'Phone required'}</div>}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {selectedMethod === 'SMS' && !user?.phone_verified && (
                                <div className="border border-amber-500/20 bg-amber-500/5 rounded-xl p-4 space-y-3">
                                    <p className="text-xs text-amber-400 font-medium">Verify your phone number first to enable SMS 2FA.</p>
                                    <PhoneVerificationSection user={user} />
                                </div>
                            )}

                            <div>
                                {!mfaSetup ? (
                                    <button
                                        onClick={handleEnableMfa}
                                        disabled={isEnabling
                                            || (selectedMethod === 'SMS'     && !user?.phone_verified)
                                            || (selectedMethod === 'FACE_ID' && !user?.is_verified)}
                                        className="btn btn-primary flex items-center gap-2 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        {isEnabling ? <Loader2 className="animate-spin" size={14} /> : <ShieldCheck size={14} />}
                                        Enable {MFA_METHODS.find(m => m.value === selectedMethod)?.label}
                                    </button>
                                ) : (
                                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="p-8 bg-black/40 border border-white/5 rounded-[32px] flex flex-col md:flex-row gap-10 items-center md:items-stretch">
                                        {/* Left — instructions, key, OTP, button */}
                                        <div className="flex flex-col justify-between gap-6 flex-1 min-w-0">
                                            <div className="space-y-1">
                                                <p className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">Handshake Authentication</p>
                                                <p className="text-sm text-gray-400 leading-relaxed">Scan the QR code with your authenticator app (Google Authenticator, Authy…) then enter the 6-digit code below.</p>
                                            </div>

                                            {mfaSetup.secret && (
                                                <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3">
                                                    <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Manual entry key</p>
                                                    <p className="font-mono text-sm text-indigo-300 break-all select-all">{mfaSetup.secret}</p>
                                                </div>
                                            )}

                                            <div className="space-y-4">
                                                <p className="text-xs text-gray-500 font-medium uppercase tracking-widest">Enter 6-digit code</p>
                                                <OtpBoxInput value={mfaForm.watch('otp_code')} onChange={(val) => mfaForm.setValue('otp_code', val)} />
                                            </div>

                                            <button
                                                onClick={mfaForm.handleSubmit((d) => confirmTotpMutation.mutate(d))}
                                                disabled={confirmTotpMutation.isPending}
                                                className="self-start px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50 flex items-center gap-2"
                                            >
                                                {confirmTotpMutation.isPending ? <><Loader2 size={14} className="animate-spin" /> Verifying…</> : <><ShieldCheck size={14} /> Authenticate Transmission</>}
                                            </button>
                                        </div>

                                        {/* Divider */}
                                        <div className="hidden md:block w-px bg-white/5 self-stretch" />

                                        {/* Right — QR code */}
                                        <div className="flex flex-col items-center justify-center gap-3 shrink-0">
                                            {mfaSetup.qr_code_base64 ? (
                                                <div className="p-4 bg-white rounded-[24px] shadow-2xl shadow-black/40">
                                                    <img src={`data:image/png;base64,${mfaSetup.qr_code_base64}`} alt="QR code" className="w-52 h-52 block" />
                                                </div>
                                            ) : (
                                                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-300 text-xs text-center w-52">
                                                    QR image unavailable — use the manual key.
                                                </div>
                                            )}
                                            <p className="text-xs text-gray-600 font-medium">Scan with authenticator app</p>
                                        </div>
                                    </motion.div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </PremiumCard>

            <PremiumCard title="Change Password" icon={Lock}>
                <ChangePasswordForm />
            </PremiumCard>

            <PremiumCard title="Session History" icon={Clock}>
                <div className="space-y-2 opacity-50 pointer-events-none">
                    <div className="flex items-center justify-between px-3 py-2.5 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="flex items-center gap-3">
                            <Monitor size={13} className="text-gray-600 shrink-0" />
                            <div>
                                <div className="text-xs font-semibold text-white">node-8x22</div>
                                <div className="text-[11px] text-gray-600">Cairo, Egypt · 192.168.1.1</div>
                            </div>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-400 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">Current</span>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2.5 bg-white/[0.02] border border-white/5 rounded-xl">
                        <div className="flex items-center gap-3">
                            <Monitor size={13} className="text-gray-600 shrink-0" />
                            <div>
                                <div className="text-xs font-semibold text-white">node-4f32</div>
                                <div className="text-[11px] text-gray-600">London, UK · 82.11.44.11</div>
                            </div>
                        </div>
                        <span className="text-[11px] text-gray-600">3 hours ago</span>
                    </div>
                </div>
            </PremiumCard>
        </div>
    );
}

// ── Section: KYC Verification ─────────────────────────────────────────────────
function KYCSection({ user }) {
    const queryClient = useQueryClient();
    const [showWizard, setShowWizard] = useState(false);

    const { data: kycStatus, isLoading } = useQuery({
        queryKey: ['kyc-status'],
        queryFn: () => kycApi.getMyStatus().then(r => r.data).catch(err => {
            if (err?.response?.status === 404) return null;
            throw err;
        }),
        retry: false,
        refetchInterval: (query) => {
            const status = query.state.data?.overall_status;
            return status === 'PROCESSING' ? 3000 : false;
        }
    });

    const handleWizardComplete = async () => {
        setShowWizard(false);
        queryClient.invalidateQueries({ queryKey: ['kyc-status'] });
    };

    const status = kycStatus?.overall_status;

    if (isLoading) return <PremiumShimmer h="200px" />;

    if (status === 'APPROVED') {
        return (
            <PremiumCard title="Identity Validation" icon={ShieldCheck}>
                <div className="p-6 sm:p-10 bg-emerald-500/5 border border-emerald-500/10 rounded-[32px] sm:rounded-[48px] flex flex-col md:flex-row items-center md:items-start text-center md:text-left gap-6 sm:gap-10">
                    <div className="w-20 h-20 rounded-3xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20 shadow-xl shadow-emerald-500/10 shrink-0">
                        <ShieldCheck size={40} />
                    </div>
                    <div>
                        <h3 className="text-xl font-semibold text-white tracking-tighter uppercase mb-2">Identity Verified</h3>
                        <p className="text-sm font-medium text-emerald-400/80 leading-relaxed max-w-xl">Your identity has been successfully verified. You now have full access to all platform features including paid bounty programs.</p>
                    </div>
                </div>
            </PremiumCard>
        );
    }

    const statusConfig = {
        PROCESSING: { 
            icon: Loader2, 
            class: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
            label: 'Processing', 
            text: 'Your documents are being analyzed. This usually takes 2–5 minutes.' 
        },
        PENDING_ADMIN_REVIEW: { 
            icon: Clock, 
            class: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
            label: 'Pending Review', 
            text: 'Automated checks are complete. An admin is now reviewing your submission for final approval.' 
        },
        REJECTED: { 
            icon: XCircle, 
            class: 'bg-red-500/10 border-red-500/20 text-red-400',
            label: 'Rejected', 
            text: 'Your verification was rejected. Please check the feedback below and resubmit.' 
        },
    };

    const cfg = statusConfig[status];

    return (
        <PremiumCard title="Identity Validation" icon={ScanFace}>
            <div className="space-y-10">
                {kycStatus && cfg && (
                    <div className={`p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border flex flex-col md:flex-row items-center gap-6 sm:gap-10 ${cfg.class}`}>
                        <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 shrink-0">
                            <cfg.icon size={32} className={status === 'PROCESSING' ? 'animate-spin' : ''} />
                        </div>
                        <div className="flex-1 text-center md:text-left">
                            <h4 className="text-lg font-semibold tracking-tighter uppercase mb-2">Status: {cfg.label}</h4>
                            <p className="text-sm font-medium opacity-70 leading-relaxed">{cfg.text}</p>
                            {kycStatus.admin_feedback && (
                                <div className="mt-6 p-4 bg-black/20 rounded-2xl border border-white/5 text-xs font-mono tracking-tighter text-left">
                                    <span className="text-red-400 font-bold uppercase mr-2">Admin Feedback:</span>
                                    {kycStatus.admin_feedback}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {(!kycStatus || status === 'REJECTED') && !showWizard && (
                    <div className="space-y-8">
                        <div className="p-6 sm:p-10 bg-indigo-500/5 border border-indigo-500/10 rounded-[32px] sm:rounded-[48px] relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[120px] pointer-events-none" />
                            <div className="relative z-10">
                                <h3 className="text-lg font-semibold text-white tracking-widest uppercase mb-6">Verify Your Identity</h3>
                                <p className="text-sm text-gray-500 max-w-2xl leading-relaxed mb-10">Verify your identity to unlock paid bounty programs and full platform access. You'll need your ID document and a quick face scan.</p>
                                
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                                    {['Upload ID Document', 'Personal Details', 'Face Verification'].map((step, i) => (
                                        <div key={i} className="flex items-center gap-4 bg-black/20 border border-white/5 p-5 rounded-3xl">
                                            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-semibold shrink-0">{i + 1}</div>
                                            <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">{step}</span>
                                        </div>
                                    ))}
                                </div>

                                <button onClick={() => setShowWizard(true)} className="px-8 sm:px-12 py-4 sm:py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-3xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4">
                                    <ScanFace size={18} /> Start Verification
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {showWizard && (
                    <div className="p-4 sm:p-8 bg-black/40 border border-white/5 rounded-[24px] sm:rounded-[48px]">
                        <KYCWizard onComplete={handleWizardComplete} onCancel={() => setShowWizard(false)} />
                    </div>
                )}
            </div>
        </PremiumCard>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
function SkillsInterestsGeneralTab({ data, bioDraft, onActivityChange, onExperienceLevelChange, onCollaborationChange, onToggleOpportunityType, onToggleSkill, onBioChange, onBioBlur }) {
    return (
        <div className="space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-4">
                    <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Frequency of Operation</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {HACKING_ACTIVITY_OPTIONS.map((option) => (
                            <button key={option} onClick={() => onActivityChange(option)} className={`px-6 py-4 rounded-3xl border text-xs font-semibold uppercase tracking-widest transition-all ${data.hackingActivityFrequency === option ? 'bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-600/20 text-white' : 'bg-white/5 border-white/5 text-gray-500 hover:text-white hover:border-white/10'}`}>
                                {option}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Threat Level / Experience</label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {EXPERIENCE_LEVEL_OPTIONS.map((option) => (
                            <button key={option} onClick={() => onExperienceLevelChange(option)} className={`w-full px-2 py-4 rounded-2xl border text-xs font-semibold uppercase tracking-widest text-center transition-all ${data.experienceLevel === option ? 'bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-600/20 text-white' : 'bg-white/5 border-white/5 text-gray-500 hover:text-white hover:border-white/10'}`}>
                                {option}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                <div className="flex items-center justify-between ml-4">
                    <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">Opportunity Nodes</label>
                    <span className="text-xs font-bold text-gray-600 uppercase tracking-widest">{data.opportunityTypes.length}/3 SELECTED</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {OPPORTUNITY_TYPE_OPTIONS.map((option) => {
                        const checked = data.opportunityTypes.includes(option);
                        const disabled = !checked && data.opportunityTypes.length >= 3;
                        return (
                            <button key={option} disabled={disabled} onClick={() => onToggleOpportunityType(option)} className={`p-6 rounded-[32px] border text-left flex items-center justify-between group transition-all ${checked ? 'bg-indigo-600 border-indigo-500 shadow-xl shadow-indigo-600/20' : disabled ? 'opacity-30 cursor-not-allowed border-white/5' : 'bg-white/5 border-white/5 hover:border-white/10 select-none'}`}>
                                <span className={`text-xs font-semibold uppercase tracking-widest ${checked ? 'text-white' : 'text-gray-500 group-hover:text-white'}`}>{option}</span>
                                {checked && <Check size={14} className="text-white" />}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-6">
                <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Primary Specializations</label>
                <div className="flex flex-wrap gap-3">
                    {GENERAL_SKILL_OPTIONS.map((skill) => {
                        const selected = data.skills.includes(skill);
                        return (
                            <button key={skill} onClick={() => onToggleSkill(skill)} className={`px-5 py-3 rounded-full border text-xs font-semibold uppercase tracking-widest transition-all ${selected ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20' : 'bg-white/5 border-white/5 text-gray-600 hover:text-white hover:border-white/10'}`}>
                                {skill}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-1 space-y-4">
                    <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Collaboration Protocol</label>
                    <div className="flex flex-col gap-3">
                        {[
                            { value: true, label: 'ENCRYPTED_JOINT_OPS' },
                            { value: false, label: 'SOLO_PROTOCOL' },
                            { value: null, label: 'PENDING_DECISION' }
                        ].map((opt) => (
                            <button key={String(opt.value)} onClick={() => onCollaborationChange(opt.value)} className={`px-6 py-5 rounded-3xl border text-left text-xs font-semibold uppercase tracking-widest transition-all ${data.openToCollaboration === opt.value ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-white/5 border-white/5 text-gray-600 hover:text-white'}`}>
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="lg:col-span-2 space-y-4">
                    <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Researcher DOSSIER / BIO</label>
                    <div className="relative">
                        <textarea value={bioDraft} onChange={(e) => onBioChange(e.target.value)} onBlur={onBioBlur} rows={6} className="w-full bg-black/40 border border-white/5 rounded-[40px] p-8 text-sm text-white font-medium outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800 resize-none leading-relaxed" placeholder="Initialize intro sequence..." />
                        <div className="hidden sm:block absolute bottom-6 right-8 text-xs font-semibold text-gray-700 uppercase tracking-widest">Structural metadata stream active</div>
                    </div>
                </div>
            </div>
        </div>
    );
}


function SelectableListSection({
    title,
    description,
    selectedValue,
    onSelectedValueChange,
    onAdd,
    options,
    items,
    emptyMessage,
    onRemove,
}) {
    return (
        <div className="card p-4 sm:p-6 space-y-4">
            <div>
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                <p className="text-sm text-gray-300 mt-1">{description}</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <select
                    value={selectedValue}
                    onChange={(event) => onSelectedValueChange(event.target.value)}
                    className="input"
                >
                    <option value="">Select an option</option>
                    {options.map((option) => (
                        <option key={option} value={option}>{option}</option>
                    ))}
                </select>
                <button
                    type="button"
                    onClick={onAdd}
                    disabled={!selectedValue}
                    className="btn-primary px-4 py-2 justify-center"
                >
                    <Plus className="h-4 w-4" />
                    Add
                </button>
            </div>

            <div className="space-y-3">
                {items.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-gray-700 px-4 py-6 text-sm text-gray-500 text-center">
                        {emptyMessage}
                    </div>
                ) : (
                    items.map((item) => (
                        <div
                            key={item}
                            className="rounded-lg border border-gray-800 bg-gray-900/70 px-4 py-3 flex items-center gap-3"
                        >
                            <div className="flex-1">
                                <p className="text-sm font-medium text-white">{item}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => onRemove(item)}
                                className="btn-ghost px-3 py-2 justify-center text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            >
                                <Trash2 className="h-4 w-4" />
                                Remove
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

function SkillsInterestsExperienceTab({ data, selectedTechnologySkill, onSelectedTechnologySkillChange, onAddTechnologySkill, onUpdateTechnologySkillProficiency, onRemoveTechnologySkill, selectedAssetType, onSelectedAssetTypeChange, onAddAssetType, onRemoveAssetType, selectedVulnerabilityType, onSelectedVulnerabilityTypeChange, onAddVulnerabilityType, onRemoveVulnerabilityType }) {
    return (
        <div className="space-y-12">
            <div className="space-y-6">
                <div className="flex items-center justify-between ml-4">
                    <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">Technology Stack</label>
                    <span className="text-xs font-bold text-gray-600 uppercase tracking-widest">{data.technologySkills.length} NODES ACTIVE</span>
                </div>
                <div className="flex flex-col md:flex-row gap-4">
                    <select value={selectedTechnologySkill} onChange={(e) => onSelectedTechnologySkillChange(e.target.value)} className="flex-1 bg-black/40 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 appearance-none cursor-pointer">
                        <option value="">SELECT TECHNOLOGY...</option>
                        {TECHNOLOGY_SKILL_OPTIONS.map((skill) => (
                            <option key={skill} value={skill} className="bg-gray-900">{skill}</option>
                        ))}
                    </select>
                    <button onClick={onAddTechnologySkill} disabled={!selectedTechnologySkill} className="px-10 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-3xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-3">
                        <Plus size={16} /> INTEGRATE NODE
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {data.technologySkills.map((skill) => (
                        <div key={skill.name} className="p-6 bg-white/[0.02] border border-white/5 rounded-[32px] flex items-center justify-between group hover:border-white/10 transition-all">
                            <div className="flex-1">
                                <div className="text-xs font-semibold text-white uppercase tracking-tight mb-1">{skill.name}</div>
                                <div className="text-xs font-bold text-indigo-400 uppercase tracking-widest">LAYER_{skill.proficiency.toUpperCase()}</div>
                            </div>
                            <div className="flex items-center gap-4">
                                <select value={skill.proficiency} onChange={(e) => onUpdateTechnologySkillProficiency(skill.name, e.target.value)} className="bg-transparent text-xs font-semibold text-gray-400 uppercase tracking-widest outline-none cursor-pointer hover:text-white transition-all">
                                    {PROFICIENCY_OPTIONS.map((opt) => (
                                        <option key={opt} value={opt} className="bg-gray-900">{opt}</option>
                                    ))}
                                </select>
                                <button onClick={() => onRemoveTechnologySkill(skill.name)} className="p-2 text-gray-700 hover:text-red-400 transition-all">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                    {data.technologySkills.length === 0 && (
                        <div className="md:col-span-2 p-12 border-2 border-dashed border-white/5 rounded-[40px] flex flex-col items-center justify-center text-gray-600">
                            <Cpu size={32} className="mb-4 opacity-20" />
                            <span className="text-xs font-semibold uppercase tracking-widest opacity-50">Stack Matrix Empty</span>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <SelectableListSection 
                    title="Asset Specializations" 
                    description="Protocols and environments frequently targeted." 
                    selectedValue={selectedAssetType} 
                    onSelectedValueChange={onSelectedAssetTypeChange} 
                    onAdd={onAddAssetType} 
                    options={ASSET_TYPE_OPTIONS} 
                    items={data.assetTypes || []} 
                    emptyMessage="NO ASSETS SPECIFIED" 
                    onRemove={onRemoveAssetType} 
                />
                <SelectableListSection 
                    title="Vulnerability Domains" 
                    description="Classes of structural weaknesses in scope." 
                    selectedValue={selectedVulnerabilityType} 
                    onSelectedValueChange={onSelectedVulnerabilityTypeChange} 
                    onAdd={onAddVulnerabilityType} 
                    options={VULNERABILITY_TYPE_OPTIONS} 
                    items={data.vulnerabilityTypes || []} 
                    emptyMessage="NO VULN CLASSES SPECIFIED" 
                    onRemove={onRemoveVulnerabilityType} 
                />
            </div>
        </div>
    );
}


function CertificationsTab({ certifications, onOpenModal, onEditCertification, onDeleteCertification }) {
    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 ml-4">
                <div>
                    <h3 className="text-lg font-semibold text-white tracking-tighter uppercase">Structural Credentials</h3>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mt-1">Verified capability certificates and licenses.</p>
                </div>
                <button onClick={onOpenModal} className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-3">
                    <Plus size={16} /> ADD CREDENTIAL
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {certifications.length === 0 ? (
                    <div className="lg:col-span-3 p-16 border-2 border-dashed border-white/5 rounded-[48px] flex flex-col items-center justify-center text-gray-600">
                        <Award size={48} className="mb-6 opacity-20" />
                        <span className="text-xs font-semibold uppercase tracking-widest opacity-50">No structural credentials found</span>
                    </div>
                ) : (
                    certifications.map((certification) => (
                        <div key={certification.id} className="p-8 bg-white/[0.02] border border-white/10 rounded-[40px] hover:border-indigo-500/30 transition-all group relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[60px] pointer-events-none" />
                            <div className="flex items-start justify-between mb-8">
                                <div className="p-4 bg-indigo-500/10 rounded-2xl text-indigo-400 border border-indigo-500/20 shadow-lg shadow-indigo-500/5">
                                    <FileText size={20} />
                                </div>
                                <div className="flex items-center gap-2">
                                    <button onClick={() => onEditCertification(certification)} className="p-2 text-gray-600 hover:text-white transition-all"><Pencil size={14} /></button>
                                    <button onClick={() => onDeleteCertification(certification.id)} className="p-2 text-gray-600 hover:text-red-400 transition-all"><Trash2 size={14} /></button>
                                </div>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-white uppercase tracking-tight mb-2 leading-tight">{certification.name}</h4>
                                <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-6">{certification.organization}</div>
                                <div className="flex items-center justify-between pt-4 border-t border-white/5">
                                    <div className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">{formatMonthYear(certification.issueDate)}</div>
                                    {certification.fileUrl && (
                                        <a href={certification.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-widest hover:text-emerald-300 transition-all">
                                            VIEW_METADATA <ExternalLink size={10} />
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}


function CertificationModal({ form, onFieldChange, onClose, onSubmit, editMode, selectedFile, onFileChange, isUploading }) {
    const fileInputRef = useRef(null);
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-xl">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-2xl bg-[#0a0a0c] border border-white/10 rounded-[32px] sm:rounded-[56px] p-6 sm:p-12 relative overflow-hidden shadow-2xl shadow-black/50 overflow-y-auto max-h-[90vh] no-scrollbar">
                <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 blur-[120px] pointer-events-none" />
                <div className="flex items-start justify-between mb-8 sm:mb-12">
                    <div>
                        <h3 className="text-2xl font-semibold text-white tracking-tighter uppercase mb-2">Sync Structural Credential</h3>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Metadata integration for capability verification.</p>
                    </div>
                    <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl text-gray-500 hover:text-white transition-all">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-8 sm:space-y-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                        <div className="space-y-3">
                            <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Credential Designation</label>
                            <input value={form.name} onChange={(e) => onFieldChange('name', e.target.value)} required className="w-full bg-black/40 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50" placeholder="OSCP, CEH, etc..." />
                        </div>
                        <div className="space-y-3">
                            <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Issuing Authority</label>
                            <input value={form.organization} onChange={(e) => onFieldChange('organization', e.target.value)} required className="w-full bg-black/40 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50" placeholder="OffSec, ECC, etc..." />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                        <div className="space-y-3">
                            <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Issue Timestamp</label>
                            <input type="month" value={form.issueDate} onChange={(e) => onFieldChange('issueDate', e.target.value)} required className="w-full bg-black/40 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50" />
                        </div>
                        <div className="space-y-3">
                            <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Expiration (Optional)</label>
                            <input type="month" value={form.expirationDate} onChange={(e) => onFieldChange('expirationDate', e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50" />
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4">Verification Metadata</label>
                        <div className="p-5 sm:p-8 bg-black/40 border border-white/5 rounded-2xl sm:rounded-[40px] flex flex-col items-center gap-6">
                            {(selectedFile || form.fileUrl) ? (
                                <div className="flex items-center gap-6 w-full">
                                    <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                                        <FileText size={28} />
                                    </div>
                                    <div className="flex-1 overflow-hidden">
                                        <div className="text-xs font-semibold text-white uppercase tracking-tight truncate">{selectedFile ? selectedFile.name : 'LEGACY_METADATA_STREAM'}</div>
                                        <div className="text-xs font-bold text-gray-600 uppercase tracking-widest mt-1">Status: STAGED_FOR_SYNC</div>
                                    </div>
                                    <button type="button" onClick={() => selectedFile ? onFileChange(null) : onFieldChange('fileUrl', '')} className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-all"><X size={16} /></button>
                                </div>
                            ) : (
                                <div className="text-center">
                                    <p className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-6 px-10">Upload structural evidence (PDF, PNG, JPG)</p>
                                    <button type="button" onClick={() => fileInputRef.current?.click()} className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest border border-white/10 transition-all">Select Payload</button>
                                </div>
                            )}
                            <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => onFileChange(e.target.files[0] || null)} accept="image/*,.pdf" />
                        </div>
                    </div>

                    <div className="flex gap-4 pt-6 border-t border-white/5">
                        <button type="button" onClick={onClose} className="flex-1 py-5 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-3xl text-xs font-semibold uppercase tracking-widest border border-white/5 transition-all">Abort Session</button>
                        <button type="submit" disabled={isUploading} className="flex-[2] py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-3xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-3">
                            {isUploading ? <Loader2 size={18} className="animate-spin" /> : <><RefreshCcw size={18} /> INITIALIZE SYNC</>}
                        </button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
}


function SkillsInterestsSection({ user }) {
    const queryClient = useQueryClient();
    const [subTab, setSubTab] = useState('General');
    const [settingsState, setSettingsState] = useState(DEFAULT_SKILLS_INTERESTS_STATE);
    const [bioDraft, setBioDraft] = useState('');
    const [selectedTechnologySkill, setSelectedTechnologySkill] = useState('');
    const [selectedAssetType, setSelectedAssetType] = useState('');
    const [selectedVulnerabilityType, setSelectedVulnerabilityType] = useState('');
    const [showCertificationModal, setShowCertificationModal] = useState(false);
    const [certificationForm, setCertificationForm] = useState(DEFAULT_CERTIFICATION_FORM);
    const [editingCertId, setEditingCertId] = useState(null);
    const [certificationFile, setCertificationFile] = useState(null);
    const [isUploadingCertFile, setIsUploadingCertFile] = useState(false);

    const { data: skillsInterestsData, isLoading } = useQuery({
        queryKey: ['skills-interests', user?.user_id],
        queryFn: () => usersApi.getMySkillsInterests().then((res) => res.data),
        enabled: user?.user_type === 'RESEARCHER' && Boolean(user?.user_id),
        staleTime: 0,
    });

    useEffect(() => {
        const mergedState = mergeSkillsInterestsState(skillsInterestsData || {});
        setSettingsState(mergedState);
        setBioDraft(mergedState.general.bio);
    }, [skillsInterestsData]);

    const saveSkillsInterestsMutation = useMutation({
        mutationFn: ({ payload }) => usersApi.updateMySkillsInterests(payload),
        onSuccess: (res, variables) => {
            const mergedState = mergeSkillsInterestsState(res.data?.data || {});
            setSettingsState(mergedState);
            setBioDraft(mergedState.general.bio);
            queryClient.setQueryData(['skills-interests', user?.user_id], mergedState);

            if (variables.clearSelection === 'technology') setSelectedTechnologySkill('');
            if (variables.clearSelection === 'asset') setSelectedAssetType('');
            if (variables.clearSelection === 'vulnerability') setSelectedVulnerabilityType('');
            if (variables.closeCertificationModal) closeCertificationModal();

            toast.success(variables.successMessage || res.data?.message || 'Matrix updated');
        },
        onError: (err, variables) => {
            if (variables?.previousState) {
                setSettingsState(variables.previousState);
                setBioDraft(variables.previousState.general.bio);
            }
            toast.error(err.userMessage || variables?.errorMessage || 'Update failed');
        },
    });

    const persistSkillsInterests = ({
        nextState,
        successMessage,
        errorMessage,
        clearSelection = null,
        closeCertificationModal: shouldCloseCertificationModal = false,
    }) => {
        const mergedState = mergeSkillsInterestsState(nextState);
        const previousState = settingsState;
        setSettingsState(mergedState);

        saveSkillsInterestsMutation.mutate({
            payload: mergedState,
            previousState,
            successMessage,
            errorMessage,
            clearSelection,
            closeCertificationModal: shouldCloseCertificationModal,
        });
    };

    const updateGeneralField = (field, value, successMessage) => {
        if (settingsState.general[field] === value) return;
        persistSkillsInterests({
            nextState: {
                ...settingsState,
                general: {
                    ...settingsState.general,
                    [field]: value,
                },
            },
            successMessage,
            errorMessage: 'Failed to update general parameters',
        });
    };

    const toggleOpportunityType = (option) => {
        const exists = settingsState.general.opportunityTypes.includes(option);
        if (!exists && settingsState.general.opportunityTypes.length >= 3) {
            toast.warning('Max 3 opportunity nodes allowed');
            return;
        }

        persistSkillsInterests({
            nextState: {
                ...settingsState,
                general: {
                    ...settingsState.general,
                    opportunityTypes: exists
                        ? settingsState.general.opportunityTypes.filter((item) => item !== option)
                        : [...settingsState.general.opportunityTypes, option],
                },
            },
            successMessage: exists ? 'Node removed' : 'Node synchronized',
            errorMessage: 'Structural failure',
        });
    };

    const toggleGeneralSkill = (skill) => {
        const exists = settingsState.general.skills.includes(skill);
        persistSkillsInterests({
            nextState: {
                ...settingsState,
                general: {
                    ...settingsState.general,
                    skills: exists
                        ? settingsState.general.skills.filter((item) => item !== skill)
                        : [...settingsState.general.skills, skill],
                },
            },
            successMessage: exists ? 'Skill purged' : 'Skill integrated',
            errorMessage: 'Structural failure',
        });
    };

    const handleBioBlur = () => {
        const trimmedBio = bioDraft.trim();
        if ((settingsState.general.bio || '') === trimmedBio) return;

        persistSkillsInterests({
            nextState: {
                ...settingsState,
                general: {
                    ...settingsState.general,
                    bio: trimmedBio,
                },
            },
            successMessage: 'Dossier updated',
            errorMessage: 'Transmission failure',
        });
    };

    const addTechnologySkill = () => {
        if (!selectedTechnologySkill) return;
        if (settingsState.experience.technologySkills.some((skill) => skill.name === selectedTechnologySkill)) {
            toast.info('Node already present in matrix');
            return;
        }

        persistSkillsInterests({
            nextState: {
                ...settingsState,
                experience: {
                    ...settingsState.experience,
                    technologySkills: [
                        ...settingsState.experience.technologySkills,
                        { name: selectedTechnologySkill, proficiency: 'Beginner' },
                    ],
                },
            },
            successMessage: 'Node integrated',
            errorMessage: 'Integration failure',
            clearSelection: 'technology',
        });
    };

    const updateTechnologySkillProficiency = (skillName, proficiency) => {
        const currentSkill = settingsState.experience.technologySkills.find((skill) => skill.name === skillName);
        if (!currentSkill || currentSkill.proficiency === proficiency) return;

        persistSkillsInterests({
            nextState: {
                ...settingsState,
                experience: {
                    ...settingsState.experience,
                    technologySkills: settingsState.experience.technologySkills.map((skill) =>
                        skill.name === skillName ? { ...skill, proficiency } : skill
                    ),
                },
            },
            successMessage: 'Proficiency calibrated',
            errorMessage: 'Calibration failure',
        });
    };

    const removeTechnologySkill = (skillName) => {
        persistSkillsInterests({
            nextState: {
                ...settingsState,
                experience: {
                    ...settingsState.experience,
                    technologySkills: settingsState.experience.technologySkills.filter((skill) => skill.name !== skillName),
                },
            },
            successMessage: 'Node purged',
            errorMessage: 'Purge failure',
        });
    };

    const addExperienceListItem = ({ field, value, duplicateMessage, successMessage, errorMessage, clearSelection }) => {
        if (!value) return;
        if (settingsState.experience[field].includes(value)) {
            toast.info(duplicateMessage);
            return;
        }

        persistSkillsInterests({
            nextState: {
                ...settingsState,
                experience: {
                    ...settingsState.experience,
                    [field]: [...settingsState.experience[field], value],
                },
            },
            successMessage,
            errorMessage,
            clearSelection,
        });
    };

    const removeExperienceListItem = (field, value, successMessage, errorMessage) => {
        persistSkillsInterests({
            nextState: {
                ...settingsState,
                experience: {
                    ...settingsState.experience,
                    [field]: settingsState.experience[field].filter((item) => item !== value),
                },
            },
            successMessage,
            errorMessage,
        });
    };

    const handleCertificationModalSubmit = async (event) => {
        event.preventDefault();
        const payload = { ...certificationForm };
        if (editingCertId) payload.id = editingCertId;
        else payload.id = Date.now().toString();

        let nextCertifications;
        if (editingCertId) {
            nextCertifications = settingsState.certifications.map((c) => (c.id === editingCertId ? payload : c));
        } else {
            nextCertifications = [...settingsState.certifications, payload];
        }

        const handlePersist = (finalCertifications) => {
            persistSkillsInterests({
                nextState: { ...settingsState, certifications: finalCertifications },
                successMessage: editingCertId ? 'Credential updated' : 'Credential integrated',
                errorMessage: 'Integration failure',
                closeCertificationModal: true,
            });
        };

        if (certificationFile) {
            try {
                setIsUploadingCertFile(true);
                const res = await usersApi.uploadCertificateFile(certificationFile);
                payload.fileUrl = res.data.fileUrl;
                if (editingCertId) {
                    nextCertifications = settingsState.certifications.map((c) => (c.id === editingCertId ? payload : c));
                } else {
                    nextCertifications = [...settingsState.certifications, payload];
                }
                handlePersist(nextCertifications);
            } catch (err) {
                toast.error(err.userMessage || 'Metadata upload failed');
            } finally {
                setIsUploadingCertFile(false);
            }
        } else {
            handlePersist(nextCertifications);
        }
    };

    const deleteCertification = (id) => {
        persistSkillsInterests({
            nextState: {
                ...settingsState,
                certifications: settingsState.certifications.filter((c) => c.id !== id),
            },
            successMessage: 'Credential purged',
            errorMessage: 'Purge failure',
        });
    };

    const openCertificationModal = (certification = null) => {
        if (certification) {
            setCertificationForm(certification);
            setEditingCertId(certification.id);
        } else {
            setCertificationForm(DEFAULT_CERTIFICATION_FORM);
            setEditingCertId(null);
        }
        setCertificationFile(null);
        setShowCertificationModal(true);
    };

    const closeCertificationModal = () => {
        setShowCertificationModal(false);
        setCertificationForm(DEFAULT_CERTIFICATION_FORM);
        setEditingCertId(null);
        setCertificationFile(null);
    };

    if (isLoading) return <PremiumShimmer h="400px" />;

    return (
        <div className="space-y-10">
            <PremiumCard title="Researcher Capability Matrix" icon={Zap}>
                <div className="space-y-10">
                    <div className="flex gap-1.5 sm:gap-2 p-1 sm:p-1.5 bg-white/5 border border-white/5 rounded-xl sm:rounded-2xl w-full sm:w-fit overflow-x-auto no-scrollbar shrink-0">
                        {SKILLS_INTERESTS_SUB_TABS.map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setSubTab(tab)}
                                className={`px-4 sm:px-6 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-xs font-semibold uppercase tracking-widest transition-all whitespace-nowrap ${
                                    subTab === tab ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-400 hover:text-white'
                                }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={subTab} className="pt-2">
                        {subTab === 'General' && (
                            <SkillsInterestsGeneralTab
                                data={settingsState.general}
                                bioDraft={bioDraft}
                                onActivityChange={(v) => updateGeneralField('hackingActivityFrequency', v, 'Activity synchronized')}
                                onExperienceLevelChange={(v) => updateGeneralField('experienceLevel', v, 'Level calibrated')}
                                onCollaborationChange={(v) => updateGeneralField('openToCollaboration', v, 'Collaboration sync')}
                                onToggleOpportunityType={toggleOpportunityType}
                                onToggleSkill={toggleGeneralSkill}
                                onBioChange={setBioDraft}
                                onBioBlur={handleBioBlur}
                            />
                        )}
                        {subTab === 'Experience' && (
                            <SkillsInterestsExperienceTab
                                data={settingsState.experience}
                                selectedTechnologySkill={selectedTechnologySkill}
                                onSelectedTechnologySkillChange={setSelectedTechnologySkill}
                                onAddTechnologySkill={addTechnologySkill}
                                onUpdateTechnologySkillProficiency={updateTechnologySkillProficiency}
                                onRemoveTechnologySkill={removeTechnologySkill}
                                selectedAssetType={selectedAssetType}
                                onSelectedAssetTypeChange={setSelectedAssetType}
                                onAddAssetType={() => addExperienceListItem({
                                    field: 'assetTypes',
                                    value: selectedAssetType,
                                    duplicateMessage: 'Node already present',
                                    successMessage: 'Asset node integrated',
                                    errorMessage: 'Integration failure',
                                    clearSelection: 'asset'
                                })}
                                onRemoveAssetType={(v) => removeExperienceListItem('assetTypes', v, 'Asset node purged', 'Purge failure')}
                                selectedVulnerabilityType={selectedVulnerabilityType}
                                onSelectedVulnerabilityTypeChange={setSelectedVulnerabilityType}
                                onAddVulnerabilityType={() => addExperienceListItem({
                                    field: 'vulnerabilityTypes',
                                    value: selectedVulnerabilityType,
                                    duplicateMessage: 'Node already present',
                                    successMessage: 'Vuln node integrated',
                                    errorMessage: 'Integration failure',
                                    clearSelection: 'vulnerability'
                                })}
                                onRemoveVulnerabilityType={(v) => removeExperienceListItem('vulnerabilityTypes', v, 'Vuln node purged', 'Purge failure')}
                            />
                        )}
                        {subTab === 'Certifications' && (
                            <CertificationsTab
                                certifications={settingsState.certifications}
                                onOpenModal={() => openCertificationModal()}
                                onEditCertification={openCertificationModal}
                                onDeleteCertification={deleteCertification}
                            />
                        )}
                    </motion.div>
                </div>
            </PremiumCard>

            <AnimatePresence>
                {showCertificationModal && (
                    <CertificationModal
                        form={certificationForm}
                        onFieldChange={(f, v) => setCertificationForm(prev => ({ ...prev, [f]: v }))}
                        onClose={closeCertificationModal}
                        onSubmit={handleCertificationModalSubmit}
                        editMode={!!editingCertId}
                        selectedFile={certificationFile}
                        onFileChange={setCertificationFile}
                        isUploading={isUploadingCertFile || saveSkillsInterestsMutation.isPending}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}


// ── Section: Appearance ───────────────────────────────────────────────────────
const THEME_OPTIONS = [
    { value: 'dark',   label: 'Dark',   icon: Moon,    desc: 'Dark background, easy on the eyes' },
    { value: 'system', label: 'System', icon: Monitor,  desc: 'Follows your OS preference' },
    { value: 'light',  label: 'Light',  icon: Sun,      desc: 'Bright, clean interface' },
];

function AppearanceSection() {
    const { theme, setTheme } = useThemeStore();

    return (
        <PremiumCard title="Theme" icon={Monitor}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {THEME_OPTIONS.map(({ value, label, icon: Icon, desc }) => {
                    const active = theme === value;
                    return (
                        <button
                            key={value}
                            onClick={() => setTheme(value)}
                            className={`relative p-4 rounded-xl border transition-all text-left flex items-center gap-3 group ${
                                active ? 'bg-indigo-600/20 border-indigo-500/50' : 'bg-white/[0.02] border-white/5 hover:border-white/15'
                            }`}
                        >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 transition-all ${active ? 'bg-indigo-500/30 border-indigo-500/40 text-indigo-300' : 'bg-white/5 border-white/10 text-gray-500 group-hover:text-gray-300'}`}>
                                <Icon size={15} />
                            </div>
                            <div>
                                <div className={`text-xs font-semibold ${active ? 'text-indigo-300' : 'text-gray-400'}`}>{label}</div>
                                <div className={`text-[11px] mt-0.5 ${active ? 'text-indigo-400/70' : 'text-gray-600'}`}>{desc}</div>
                            </div>
                            {active && <div className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-[0_0_6px_rgba(99,102,241,0.8)]" />}
                        </button>
                    );
                })}
            </div>
        </PremiumCard>
    );
}

const COUNTRY_NAMES = [
    'Afghanistan','Albania','Algeria','Angola','Argentina','Armenia','Australia','Austria','Azerbaijan',
    'Bahrain','Bangladesh','Belarus','Belgium','Bolivia','Bosnia and Herzegovina','Brazil','Bulgaria',
    'Cambodia','Cameroon','Canada','Chile','China','Colombia','Congo','Costa Rica','Croatia','Cuba','Czech Republic',
    'Denmark','Dominican Republic','Ecuador','Egypt','El Salvador','Estonia','Ethiopia',
    'Finland','France','Georgia','Germany','Ghana','Greece','Guatemala','Honduras','Hungary',
    'India','Indonesia','Iran','Iraq','Ireland','Israel','Italy','Ivory Coast',
    'Jamaica','Japan','Jordan','Kazakhstan','Kenya','Kuwait','Kyrgyzstan',
    'Latvia','Lebanon','Libya','Lithuania','Luxembourg',
    'Malaysia','Mexico','Moldova','Morocco','Mozambique','Myanmar',
    'Nepal','Netherlands','New Zealand','Nicaragua','Nigeria','North Korea','Norway',
    'Oman','Pakistan','Panama','Paraguay','Peru','Philippines','Poland','Portugal',
    'Qatar','Romania','Russia','Rwanda','Saudi Arabia','Senegal','Serbia','Singapore',
    'Slovakia','Slovenia','Somalia','South Africa','South Korea','Spain','Sri Lanka','Sudan','Sweden','Switzerland','Syria',
    'Taiwan','Tajikistan','Tanzania','Thailand','Tunisia','Turkey','Turkmenistan',
    'Uganda','Ukraine','United Arab Emirates','United Kingdom','United States','Uruguay','Uzbekistan',
    'Venezuela','Vietnam','Yemen','Zambia','Zimbabwe',
];

// ── Section: Organization Settings (ORG_MEMBER only) ─────────────────────────
function OrgSettingsSection() {
    const queryClient = useQueryClient();
    const [form, setForm] = useState(null);

    const { data: org, isLoading, isError } = useQuery({
        queryKey: ['myOrgSettings'],
        queryFn: () => orgsApi.getMy().then(r => r.data),
        staleTime: 30_000,
    });

    // Sync form when org data loads
    useEffect(() => {
        if (org && !form) {
            setForm({
                name: org.name || '',
                website: org.website || '',
                industry: org.industry || '',
                country: org.country || '',
                description: org.description || '',
            });
        }
    }, [org]);

    const saveMutation = useMutation({
        mutationFn: (data) => orgsApi.update(org.organization_id, data),
        onSuccess: () => {
            toast.success('Organization settings saved');
            queryClient.invalidateQueries({ queryKey: ['myOrgSettings'] });
            queryClient.invalidateQueries({ queryKey: ['my-org'] });
        },
        onError: (err) => toast.error(err.response?.data?.detail || 'Failed to save settings'),
    });

    if (isLoading) return (
        <div className="space-y-4 max-w-2xl">
            {Array(5).fill(0).map((_, i) => <div key={i} className="h-14 bg-white/5 rounded-2xl animate-pulse" />)}
        </div>
    );

    if (isError || !org) return (
        <div className="max-w-2xl p-6 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm">
            Could not load organization data. Make sure you are a member of an organization.
        </div>
    );

    if (!form) return null;

    const textFields = [
        { key: 'name', label: 'Organization Name', placeholder: 'Your company name' },
        { key: 'website', label: 'Website', placeholder: 'https://yourcompany.com' },
        { key: 'industry', label: 'Industry', placeholder: 'e.g. Fintech, Healthcare, E-commerce' },
    ];

    return (
        <div className="space-y-8 max-w-2xl">
            <div className="space-y-4">
                {textFields.map(({ key, label, placeholder }) => (
                    <div key={key}>
                        <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2">{label}</label>
                        <input
                            type="text"
                            value={form[key]}
                            onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                            placeholder={placeholder}
                            className="input w-full"
                        />
                    </div>
                ))}
                <div>
                    <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2">Country</label>
                    <CountryDropdown
                        value={form.country}
                        onChange={v => setForm(f => ({ ...f, country: v }))}
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2">Description</label>
                    <textarea
                        rows={4}
                        value={form.description}
                        onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                        placeholder="Brief description of your organization and what you do..."
                        className="input w-full resize-none"
                    />
                </div>
            </div>
            <button
                onClick={() => saveMutation.mutate(form)}
                disabled={saveMutation.isPending}
                className="btn btn-primary flex items-center gap-2 px-8"
            >
                {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
        </div>
    );
}

const ALL_TABS = ['Profile', 'Security', 'Verification', 'Skills & Interests', 'Appearance'];

export default function Settings() {
    const { user } = useAuthStore();
    const [tab, setTab] = useState('Profile');

    const TABS = (() => {
        if (user?.user_type === 'RESEARCHER') return ALL_TABS;
        if (user?.user_type === 'ORG_MEMBER') {
            return ['Profile', 'Security', 'Organization', 'Appearance'];
        }
        return ['Profile', 'Security', 'Appearance'];
    })();

    useEffect(() => {
        if (user?.user_type !== 'RESEARCHER' && (tab === 'Skills & Interests' || tab === 'Verification')) {
            setTab('Profile');
        }
        if (user?.user_type !== 'ORG_MEMBER' && tab === 'Organization') {
            setTab('Profile');
        }
    }, [tab, user?.user_type]);

    const tabIcons = {
        'Profile': Users,
        'Security': ShieldCheck,
        'Verification': FileText,
        'Skills & Interests': Zap,
        'Organization': Building2,
        'Appearance': Moon,
    };

    const tabSubtitles = {
        'Profile':            'Update your name, avatar, bio, and notification preferences.',
        'Security':           'Manage your password and two-factor authentication.',
        'Verification':       'Complete identity verification to unlock all platform features.',
        'Skills & Interests': 'Showcase your technical skills, certifications, and experience.',
        'Organization':       'Manage your organization profile and public metadata.',
        'Appearance':         'Choose your preferred color theme for the interface.',
    };

    return (
        <div className="pb-20 space-y-8 leading-none relative z-10">
            {/* Header with tabs integrated */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Settings</h1>
                    <p className="text-xs sm:text-sm text-white/50 font-medium mt-2 leading-relaxed">
                        {tabSubtitles[tab]}
                    </p>
                </div>
                <div className="flex gap-1.5 p-1.5 bg-black/40 border border-white/10 rounded-2xl overflow-x-auto no-scrollbar shrink-0">
                    {TABS.map((t) => {
                        const Icon = tabIcons[t] || FileText;
                        return (
                            <button
                                key={t}
                                onClick={() => setTab(t)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                                    tab === t
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <Icon size={13} />
                                {t}
                            </button>
                        );
                    })}
                </div>
            </div>

            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={tab}
                className="relative z-10"
            >
                {tab === 'Profile'           && <ProfileSection user={user} />}
                {tab === 'Security'          && <SecuritySection user={user} />}
                {tab === 'Verification'      && <KYCSection user={user} />}
                {tab === 'Skills & Interests' && <SkillsInterestsSection user={user} />}
                {tab === 'Organization'      && <OrgSettingsSection />}
                {tab === 'Appearance'        && <AppearanceSection />}
            </motion.div>
        </div>
    );
}
