import { useEffect, useRef, useState } from 'react';
import { authApi, usersApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, CheckCircle, QrCode, Phone, ShieldOff, MessageCircle, ShieldCheck, Clock, XCircle, ScanFace, Plus, Trash2, X, Pencil, FileText, ExternalLink, Moon, Sun, Monitor } from 'lucide-react';
import { toast } from 'react-toastify';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import KYCWizard from '../../components/kyc/KYCWizard';
import OrgDocumentsSection from '../../components/kyc/OrgDocumentsSection';
import { kycApi } from '../../api';

// ── Schemas ──────────────────────────────────────────────────────────────────
const profileSchema = z.object({
    full_name: z.string().min(1, 'Name is required'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    bio: z.string().optional(),
    notification_preference: z.enum(['EMAIL', 'SMS', 'BOTH', 'NONE']).optional(),
});

const passwordSchema = z.object({
    current_password: z.string().min(1, 'Current password is required'),
    new_password: z.string().min(8, 'Password must be at least 8 characters'),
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

// ── Section: Profile ──────────────────────────────────────────────────────────
function ProfileSection({ user }) {
    const { setUser } = useAuthStore();
    const avatarRef = useRef(null);
    const [avatarUrl, setAvatarUrl] = useState(user?.researcher?.profile_pic_url || null);

    const { register, handleSubmit, formState: { errors } } = useForm({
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
            toast.success(res.data?.message || 'Settings updated successfully');
        },
        onError: (err) => toast.error(err.userMessage || 'Update failed'),
    });

    const avatarMutation = useMutation({
        mutationFn: (file) => usersApi.uploadProfilePicture(file),
        onSuccess: (res) => {
            setAvatarUrl(res.data.profile_pic_url);
            toast.success('Profile picture updated');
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
        <div className="card p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">Personal Information</h3>

            {/* Avatar */}
            <div className="flex items-center gap-4">
                <button
                    type="button"
                    onClick={() => avatarRef.current?.click()}
                    className="relative h-16 w-16 rounded-full overflow-hidden bg-indigo-700 flex items-center justify-center text-white font-bold text-xl hover:opacity-80 transition-opacity focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    title="Change profile picture"
                >
                    {avatarUrl
                        ? <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                        : initials
                    }
                    {avatarMutation.isPending && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <Loader2 className="animate-spin h-5 w-5 text-white" />
                        </div>
                    )}
                </button>
                <input
                    ref={avatarRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) avatarMutation.mutate(file);
                        e.target.value = '';
                    }}
                />
                <div>
                    <p className="text-sm text-white font-medium">Profile picture</p>
                    <p className="text-xs text-gray-500">JPEG, PNG or WebP · max 5 MB</p>
                </div>
            </div>

            <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Full name</label>
                        <input {...register('full_name')} className="input" />
                        {errors.full_name && <p className="mt-1 text-xs text-red-500">{errors.full_name.message}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Username</label>
                        <input {...register('username')} className="input" />
                        {errors.username && <p className="mt-1 text-xs text-red-500">{errors.username.message}</p>}
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                    <input value={user?.email || ''} disabled className="input opacity-50 cursor-not-allowed" />
                </div>
                {user?.user_type === 'RESEARCHER' && (
                    <>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Bio</label>
                            <textarea {...register('bio')} rows={3} className="input" placeholder="Tell organizations about your background..." />
                        </div>
                    </>
                )}
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Notification Preference</label>
                    <select {...register('notification_preference')} className="input">
                        <option value="EMAIL">Email</option>
                        <option value="SMS">SMS</option>
                        <option value="BOTH">Email & SMS</option>
                        <option value="NONE">None</option>
                    </select>
                </div>
                <button type="submit" disabled={mutation.isPending} className="btn-primary px-4 py-2 flex items-center gap-2">
                    {mutation.isPending && <Loader2 className="animate-spin h-4 w-4" />}
                    Save changes
                </button>
            </form>
        </div>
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
                    onFocus={e => e.target.select()}
                    className={['w-9 h-10 text-center text-white font-mono text-base rounded-lg border outline-none transition-all bg-gray-800/80',
                        value[idx] ? 'border-indigo-500 shadow-[0_0_0_2px_rgba(99,102,241,0.3)]'
                                   : 'border-gray-600 focus:border-indigo-500 focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)]'].join(' ')}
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
                    onFocus={e => e.target.select()}
                    className={['w-10 h-12 text-center text-white font-mono text-lg rounded-xl border outline-none transition-all bg-gray-800/80',
                        value[idx] ? 'border-indigo-500 shadow-[0_0_0_2px_rgba(99,102,241,0.4)]'
                                   : 'border-gray-600 focus:border-indigo-400 focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)]'].join(' ')}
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

// ── Section: Security ─────────────────────────────────────────────────────────
const MFA_METHODS = [
    { value: 'TOTP',     label: 'Authenticator App', description: 'Google Authenticator, Authy, or similar TOTP apps', icon: 'qr' },
    { value: 'EMAIL',    label: 'Email OTP',          description: 'Receive a one-time code via email', icon: 'mail' },
    { value: 'SMS',      label: 'SMS',                description: 'Receive a one-time code via text message', icon: 'sms' },
    { value: 'FACE_ID',  label: 'Face ID',            description: 'Verify your identity using your camera (requires verified KYC)', icon: 'face' },
];

function SecuritySection({ user }) {
    const [mfaSetup, setMfaSetup] = useState(null);
    const [mfaEnabled, setMfaEnabled] = useState(user?.mfa_enabled || false);
    const [selectedMethod, setSelectedMethod] = useState('TOTP');

    const pwForm = useForm({ resolver: zodResolver(passwordSchema) });
    const mfaForm = useForm({ resolver: zodResolver(mfaConfirmSchema) });

    // ── Change Password ───────────────────────────────────────────────────────
    const pwMutation = useMutation({
        mutationFn: (data) => authApi.changePassword({
            current_password: data.current_password,
            new_password: data.new_password,
        }),
        onSuccess: () => { toast.success('Password changed successfully'); pwForm.reset(); },
        onError: (err) => toast.error(err.userMessage || 'Password change failed'),
    });

    // ── Enable MFA mutations ──────────────────────────────────────────────────
    const enableTotpMutation = useMutation({
        mutationFn: () => authApi.enableMfa(),
        onSuccess: (res) => setMfaSetup(res.data),
        onError: (err) => toast.error(err.userMessage || 'Failed to start TOTP setup'),
    });

    const enableEmailMutation = useMutation({
        mutationFn: () => authApi.enableMfaEmail(),
        onSuccess: () => { setMfaEnabled(true); toast.success('Email OTP 2FA enabled'); },
        onError: (err) => toast.error(err.userMessage || 'Failed to enable Email 2FA'),
    });

    const enableSmsMutation = useMutation({
        mutationFn: () => authApi.enableMfaSms(),
        onSuccess: () => { setMfaEnabled(true); toast.success('SMS 2FA enabled'); },
        onError: (err) => toast.error(err.userMessage || 'Failed to enable SMS 2FA'),
    });

    const enableFaceMutation = useMutation({
        mutationFn: () => authApi.enableMfaFace(),
        onSuccess: () => { setMfaEnabled(true); toast.success('Face ID 2FA enabled'); },
        onError: (err) => toast.error(err.userMessage || err.response?.data?.detail || 'Failed to enable Face ID 2FA'),
    });

    const confirmTotpMutation = useMutation({
        mutationFn: (data) => authApi.confirmMfa(data.otp_code),
        onSuccess: () => { setMfaEnabled(true); setMfaSetup(null); toast.success('Authenticator app 2FA enabled'); },
        onError: (err) => toast.error(err.userMessage || 'Invalid OTP code — try again'),
    });

    const disableMfaMutation = useMutation({
        mutationFn: () => authApi.disableMfa(),
        onSuccess: () => { setMfaEnabled(false); setMfaSetup(null); toast.success('2FA disabled'); },
        onError: (err) => toast.error(err.userMessage || 'Failed to disable 2FA'),
    });

    const handleEnableMfa = () => {
        if (selectedMethod === 'TOTP') {
            enableTotpMutation.mutate();
        } else if (selectedMethod === 'EMAIL') {
            enableEmailMutation.mutate();
        } else if (selectedMethod === 'SMS') {
            if (!user?.phone_verified) {
                toast.warning('Verify your phone number first before enabling SMS 2FA');
                return;
            }
            enableSmsMutation.mutate();
        } else if (selectedMethod === 'FACE_ID') {
            if (!user?.is_verified) {
                toast.warning('Your identity (KYC) must be approved before enabling Face ID 2FA');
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
            {/* Change password */}
            <div className="card p-6 space-y-4">
                <h3 className="text-lg font-semibold text-white">Change Password</h3>
                <form onSubmit={pwForm.handleSubmit((d) => pwMutation.mutate(d))} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Current password</label>
                        <input {...pwForm.register('current_password')} type="password" className="input" placeholder="••••••••" />
                        {pwForm.formState.errors.current_password && (
                            <p className="mt-1 text-xs text-red-500">{pwForm.formState.errors.current_password.message}</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">New password</label>
                        <input {...pwForm.register('new_password')} type="password" className="input" placeholder="••••••••" />
                        {pwForm.formState.errors.new_password && (
                            <p className="mt-1 text-xs text-red-500">{pwForm.formState.errors.new_password.message}</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Confirm new password</label>
                        <input {...pwForm.register('confirm_password')} type="password" className="input" placeholder="••••••••" />
                        {pwForm.formState.errors.confirm_password && (
                            <p className="mt-1 text-xs text-red-500">{pwForm.formState.errors.confirm_password.message}</p>
                        )}
                    </div>
                    <button type="submit" disabled={pwMutation.isPending} className="btn-primary px-4 py-2 flex items-center gap-2">
                        {pwMutation.isPending && <Loader2 className="animate-spin h-4 w-4" />}
                        Update password
                    </button>
                </form>
            </div>

            {/* Phone verification */}
            <PhoneVerificationSection user={user} />

            {/* 2FA */}
            <div className="card p-6 space-y-4">
                <h3 className="text-lg font-semibold text-white">Two-Factor Authentication</h3>

                {mfaEnabled ? (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-green-400">
                            <CheckCircle className="h-5 w-5" />
                            <span>2FA is enabled on your account</span>
                        </div>
                        <button
                            onClick={() => disableMfaMutation.mutate()}
                            disabled={disableMfaMutation.isPending}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10 transition-colors text-sm disabled:opacity-50"
                        >
                            {disableMfaMutation.isPending
                                ? <Loader2 className="animate-spin h-4 w-4" />
                                : <ShieldOff className="h-4 w-4" />
                            }
                            Disable 2FA
                        </button>
                    </div>
                ) : mfaSetup ? (
                    <div className="space-y-4">
                        <p className="text-sm text-gray-400">
                            Scan this QR code with your authenticator app, then enter the 6-digit code to confirm.
                        </p>
                        <div className="bg-white p-4 rounded-lg w-fit">
                            <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(mfaSetup.totp_uri)}&size=200x200`}
                                alt="TOTP QR Code"
                                className="h-48 w-48"
                            />
                        </div>
                        <p className="text-xs text-gray-500">
                            Manual key: <code className="bg-gray-800 px-1 rounded">{mfaSetup.secret}</code>
                        </p>
                        <form onSubmit={mfaForm.handleSubmit((d) => confirmTotpMutation.mutate(d))} className="flex gap-3 items-start">
                            <div>
                                <input
                                    {...mfaForm.register('otp_code')}
                                    className="input w-36"
                                    placeholder="000000"
                                    maxLength={6}
                                />
                                {mfaForm.formState.errors.otp_code && (
                                    <p className="mt-1 text-xs text-red-500">{mfaForm.formState.errors.otp_code.message}</p>
                                )}
                            </div>
                            <button type="submit" disabled={confirmTotpMutation.isPending} className="btn-primary px-4 py-2 flex items-center gap-2">
                                {confirmTotpMutation.isPending && <Loader2 className="animate-spin h-4 w-4" />}
                                Confirm
                            </button>
                            <button type="button" onClick={() => setMfaSetup(null)} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-300">
                                Cancel
                            </button>
                        </form>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <p className="text-sm text-gray-400">Add an extra layer of security to your account.</p>
                        <div className="space-y-2">
                            {MFA_METHODS.map((method) => {
                                const needsPhone   = method.value === 'SMS';
                                const needsKyc     = method.value === 'FACE_ID';
                                const phoneUnverified = needsPhone && !user?.phone_verified;
                                const noPhone      = needsPhone && !user?.phone_number;
                                const kycRequired  = needsKyc && !user?.is_verified;
                                const blocked      = phoneUnverified || kycRequired;

                                const methodIcon = method.icon === 'face'
                                    ? <ScanFace className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
                                    : method.icon === 'qr'
                                    ? <QrCode className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
                                    : method.icon === 'mail'
                                    ? <ShieldCheck className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
                                    : <MessageCircle className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />;

                                return (
                                    <label
                                        key={method.value}
                                        className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                                            blocked
                                                ? 'border-gray-800 opacity-50 cursor-not-allowed'
                                                : selectedMethod === method.value
                                                ? 'border-indigo-500 bg-indigo-500/10 cursor-pointer'
                                                : 'border-gray-700 hover:border-gray-600 cursor-pointer'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="mfa_method"
                                            value={method.value}
                                            checked={selectedMethod === method.value}
                                            onChange={() => !blocked && setSelectedMethod(method.value)}
                                            disabled={blocked}
                                            className="mt-0.5"
                                        />
                                        {methodIcon}
                                        <div className="flex-1">
                                            <p className="text-sm font-medium text-white flex items-center gap-2">
                                                {method.label}
                                                {method.value === 'FACE_ID' && (
                                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 font-semibold tracking-wide">
                                                        BIOMETRIC
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {noPhone
                                                    ? 'Add and verify a phone number first'
                                                    : phoneUnverified
                                                    ? 'Verify your phone number first'
                                                    : kycRequired
                                                    ? 'Requires approved identity verification (KYC)'
                                                    : method.description}
                                            </p>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                        <button
                            onClick={handleEnableMfa}
                            disabled={isEnabling}
                            className="btn-primary px-4 py-2 flex items-center gap-2"
                        >
                            {isEnabling ? <Loader2 className="animate-spin h-4 w-4" /> : <QrCode className="h-4 w-4" />}
                            Enable 2FA
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Section: KYC Verification ─────────────────────────────────────────────────
function KYCSection({ user }) {
    const { setUser } = useAuthStore();
    const queryClient = useQueryClient();
    const [showWizard, setShowWizard] = useState(false);

    const { data: kycStatus, isLoading } = useQuery({
        queryKey: ['kyc-status'],
        queryFn: () => kycApi.getMyStatus().then(r => r.data).catch(err => {
            if (err?.response?.status === 404) return null; // no report yet
            throw err;
        }),
        retry: false,
    });

    const handleWizardComplete = async () => {
        setShowWizard(false);
        queryClient.invalidateQueries({ queryKey: ['kyc-status'] });
    };

    if (kycStatus?.overall_status === 'APPROVED') {
        return (
            <div className="card p-6">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center">
                        <ShieldCheck className="h-6 w-6 text-emerald-400" />
                    </div>
                    <div>
                        <h3 className="text-white font-semibold">Identity Verified</h3>
                        <p className="text-emerald-400 text-sm">Your account has been verified. You have full access to paid programs.</p>
                    </div>
                </div>
            </div>
        );
    }

    const statusConfig = {
        PROCESSING: { icon: <Loader2 className="h-6 w-6 text-indigo-400 animate-spin" />, color: 'indigo', label: 'Processing', text: 'Your documents are being analyzed by our AI system. This usually takes a few minutes.' },
        PENDING_ADMIN_REVIEW: { icon: <Clock className="h-6 w-6 text-amber-400" />, color: 'amber', label: 'Under Review', text: 'Our AI has pre-screened your submission. An admin will review and make a final decision shortly.' },
        REJECTED: { icon: <XCircle className="h-6 w-6 text-red-400" />, color: 'red', label: 'Rejected', text: 'Your last submission was rejected. You can start a new verification below.' },
    };

    const status = kycStatus?.overall_status;
    const cfg = statusConfig[status];

    return (
        <div className="space-y-4">
            {/* Status card (if report exists) */}
            {!isLoading && kycStatus && cfg && (
                <div className={`card p-5 border border-${cfg.color}-500/30 bg-${cfg.color}-900/10`}>
                    <div className="flex items-start gap-3">
                        <div className={`w-11 h-11 rounded-full bg-${cfg.color}-500/20 flex items-center justify-center shrink-0`}>
                            {cfg.icon}
                        </div>
                        <div className="flex-1">
                            <p className={`text-${cfg.color}-300 font-semibold`}>{cfg.label}</p>
                            <p className="text-gray-400 text-sm mt-0.5">{cfg.text}</p>
                            {kycStatus.admin_feedback && (
                                <p className="text-sm mt-2 text-red-300 bg-red-900/20 rounded-lg px-3 py-2">
                                    Admin feedback: {kycStatus.admin_feedback}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Get-verified CTA (when no active report, or rejected) */}
            {(!kycStatus || status === 'REJECTED') && !showWizard && (
                <div className="card p-6 space-y-4">
                    <div className="flex items-center gap-3">
                        <ScanFace className="h-6 w-6 text-indigo-400" />
                        <h3 className="text-white font-semibold">Identity Verification</h3>
                    </div>
                    <p className="text-gray-400 text-sm">
                        Verify your identity to unlock paid bug bounty programs. The process takes about 2 minutes
                        and requires a government-issued ID and a live selfie.
                    </p>
                    <ul className="space-y-1.5 text-sm text-gray-400">
                        {['Photo of your ID (front)', 'Photo of your ID (back)', 'Live selfie with liveness check'].map(item => (
                            <li key={item} className="flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-indigo-400 shrink-0" />
                                {item}
                            </li>
                        ))}
                    </ul>
                    <button
                        onClick={() => setShowWizard(true)}
                        className="btn-primary px-5 py-2.5 flex items-center gap-2"
                    >
                        <ScanFace className="h-4 w-4" />
                        Start Verification
                    </button>
                </div>
            )}

            {/* Embedded wizard */}
            {showWizard && (
                <div className="card p-6">
                    <KYCWizard
                        onComplete={handleWizardComplete}
                        onCancel={() => setShowWizard(false)}
                    />
                </div>
            )}
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
function SkillsInterestsGeneralTab({ data, bioDraft, onActivityChange, onExperienceLevelChange, onCollaborationChange, onToggleOpportunityType, onToggleSkill, onBioChange, onBioBlur }) {
    return (
        <div className="card p-6 space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-white">General</h3>
                <p className="text-sm text-gray-400 mt-1">Set your current activity, focus areas, and short introduction.</p>
            </div>

            <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-300">Hacking Activity Frequency</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {HACKING_ACTIVITY_OPTIONS.map((option) => (
                        <label
                            key={option}
                            className={`rounded-lg border px-4 py-3 text-sm cursor-pointer transition-colors ${
                                data.hackingActivityFrequency === option
                                    ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                    : 'border-gray-700 text-gray-400 hover:border-gray-600'
                            }`}
                        >
                            <input
                                type="radio"
                                name="hacking_activity_frequency"
                                value={option}
                                checked={data.hackingActivityFrequency === option}
                                onChange={() => onActivityChange(option)}
                                className="sr-only"
                            />
                            {option}
                        </label>
                    ))}
                </div>
            </div>

            <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-300">Experience Level</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
                    {EXPERIENCE_LEVEL_OPTIONS.map((option) => (
                        <label
                            key={option}
                            className={`rounded-lg border px-4 py-3 text-sm cursor-pointer transition-colors ${
                                data.experienceLevel === option
                                    ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                    : 'border-gray-700 text-gray-400 hover:border-gray-600'
                            }`}
                        >
                            <input
                                type="radio"
                                name="experience_level"
                                value={option}
                                checked={data.experienceLevel === option}
                                onChange={() => onExperienceLevelChange(option)}
                                className="sr-only"
                            />
                            {option}
                        </label>
                    ))}
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                    <label className="block text-sm font-medium text-gray-300">Opportunity Types</label>
                    <span className="text-xs text-gray-500">{data.opportunityTypes.length}/3 selected</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {OPPORTUNITY_TYPE_OPTIONS.map((option) => {
                        const checked = data.opportunityTypes.includes(option);
                        const disabled = !checked && data.opportunityTypes.length >= 3;

                        return (
                            <label
                                key={option}
                                className={`rounded-lg border px-4 py-3 text-sm transition-colors ${
                                    checked
                                        ? 'border-indigo-500 bg-indigo-500/10 text-white cursor-pointer'
                                        : disabled
                                        ? 'border-gray-800 text-gray-600 cursor-not-allowed'
                                        : 'border-gray-700 text-gray-400 hover:border-gray-600 cursor-pointer'
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => onToggleOpportunityType(option)}
                                    disabled={disabled}
                                    className="sr-only"
                                />
                                {option}
                            </label>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-300">Skills</label>
                <div className="flex flex-wrap gap-2">
                    {GENERAL_SKILL_OPTIONS.map((skill) => {
                        const selected = data.skills.includes(skill);

                        return (
                            <button
                                key={skill}
                                type="button"
                                onClick={() => onToggleSkill(skill)}
                                className={`px-3 py-2 rounded-full border text-sm transition-colors ${
                                    selected
                                        ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                        : 'border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-200'
                                }`}
                            >
                                {skill}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-300">Open to Collaboration?</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                        { value: true, label: 'Sure!' },
                        { value: false, label: 'No, not now' },
                        { value: null, label: 'I don\'t know' }
                    ].map((opt) => (
                        <label
                            key={String(opt.value)}
                            className={`rounded-lg border px-4 py-3 text-sm cursor-pointer transition-colors ${
                                data.openToCollaboration === opt.value
                                    ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                    : 'border-gray-700 text-gray-400 hover:border-gray-600'
                            }`}
                        >
                            <input
                                type="radio"
                                name="open_to_collaboration"
                                checked={data.openToCollaboration === opt.value}
                                onChange={() => onCollaborationChange(opt.value)}
                                className="sr-only"
                            />
                            {opt.label}
                        </label>
                    ))}
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Bio</label>
                <textarea
                    value={bioDraft}
                    onChange={(event) => onBioChange(event.target.value)}
                    onBlur={onBioBlur}
                    rows={4}
                    className="input"
                    placeholder="Write a short bio about your interests and strengths..."
                />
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
        <div className="card p-6 space-y-4">
            <div>
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                <p className="text-sm text-gray-400 mt-1">{description}</p>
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

function SkillsInterestsExperienceTab({
    data,
    selectedTechnologySkill,
    onSelectedTechnologySkillChange,
    onAddTechnologySkill,
    onUpdateTechnologySkillProficiency,
    onRemoveTechnologySkill,
    selectedAssetType,
    onSelectedAssetTypeChange,
    onAddAssetType,
    onRemoveAssetType,
    selectedVulnerabilityType,
    onSelectedVulnerabilityTypeChange,
    onAddVulnerabilityType,
    onRemoveVulnerabilityType,
}) {
    return (
        <div className="space-y-6">
            <div className="card p-6 space-y-4">
                <div>
                    <h3 className="text-lg font-semibold text-white">Technology Skills</h3>
                    <p className="text-sm text-gray-400 mt-1">Add technologies you work with and assign a proficiency level.</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                    <select
                        value={selectedTechnologySkill}
                        onChange={(event) => onSelectedTechnologySkillChange(event.target.value)}
                        className="input"
                    >
                        <option value="">Select a skill</option>
                        {TECHNOLOGY_SKILL_OPTIONS.map((skill) => (
                            <option key={skill} value={skill}>{skill}</option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={onAddTechnologySkill}
                        disabled={!selectedTechnologySkill}
                        className="btn-primary px-4 py-2 justify-center"
                    >
                        <Plus className="h-4 w-4" />
                        Add
                    </button>
                </div>

                <div className="space-y-3">
                    {data.technologySkills.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-gray-700 px-4 py-6 text-sm text-gray-500 text-center">
                            No technology skills added yet.
                        </div>
                    ) : (
                        data.technologySkills.map((skill) => (
                            <div
                                key={skill.name}
                                className="rounded-lg border border-gray-800 bg-gray-900/70 px-4 py-3 flex flex-col md:flex-row md:items-center gap-3"
                            >
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-white">{skill.name}</p>
                                </div>
                                <select
                                    value={skill.proficiency}
                                    onChange={(event) => onUpdateTechnologySkillProficiency(skill.name, event.target.value)}
                                    className="input md:w-48"
                                >
                                    {PROFICIENCY_OPTIONS.map((option) => (
                                        <option key={option} value={option}>{option}</option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={() => onRemoveTechnologySkill(skill.name)}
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

            <SelectableListSection
                title="Asset Types"
                description="Choose an asset type from the dropdown, add it, and remove it from the list if needed."
                selectedValue={selectedAssetType}
                onSelectedValueChange={onSelectedAssetTypeChange}
                onAdd={onAddAssetType}
                options={ASSET_TYPE_OPTIONS}
                items={data.assetTypes}
                emptyMessage="No asset types added yet."
                onRemove={onRemoveAssetType}
            />

            <SelectableListSection
                title="Vulnerability Types"
                description="Choose a vulnerability type from the dropdown, add it, and remove it from the list if needed."
                selectedValue={selectedVulnerabilityType}
                onSelectedValueChange={onSelectedVulnerabilityTypeChange}
                onAdd={onAddVulnerabilityType}
                options={VULNERABILITY_TYPE_OPTIONS}
                items={data.vulnerabilityTypes}
                emptyMessage="No vulnerability types added yet."
                onRemove={onRemoveVulnerabilityType}
            />
        </div>
    );
}

function CertificationsTab({ certifications, onOpenModal, onEditCertification, onDeleteCertification }) {
    return (
        <div className="card p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h3 className="text-lg font-semibold text-white">Licenses and Certifications</h3>
                    <p className="text-sm text-gray-400 mt-1">Add certifications and manage them from the table below.</p>
                </div>
                <button type="button" onClick={onOpenModal} className="btn-primary px-4 py-2">
                    + Add certification
                </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-800">
                <table className="min-w-full divide-y divide-gray-800">
                    <thead className="bg-gray-900/80">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">Certification Name</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">Issue Date</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">File</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800 bg-gray-950/50">
                        {certifications.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                                    No certifications added yet.
                                </td>
                            </tr>
                        ) : (
                            certifications.map((certification) => (
                                <tr key={certification.id} className="hover:bg-gray-900/40 transition-colors">
                                    <td className="px-4 py-3 text-sm text-white">
                                        <button
                                            type="button"
                                            onClick={() => onEditCertification(certification)}
                                            className="text-left hover:text-indigo-400 transition-colors"
                                        >
                                            {certification.name}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-300">{formatMonthYear(certification.issueDate)}</td>
                                    <td className="px-4 py-3 text-sm">
                                        {certification.fileUrl ? (
                                            <FileText className="h-4 w-4 text-indigo-400" />
                                        ) : (
                                            <span className="text-gray-600">—</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() => onEditCertification(certification)}
                                                className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDeleteCertification(certification.id)}
                                                className="text-sm text-red-400 hover:text-red-300"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function CertificationModal({ form, onFieldChange, onClose, onSubmit, editMode, selectedFile, onFileChange, isUploading }) {
    const fileInputRef = useRef(null);
    const isPdf = (url) => url && url.toLowerCase().endsWith('.pdf');
    const isImage = (url) => url && /\.(jpe?g|png|webp)$/i.test(url);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="card w-full max-w-2xl p-6 space-y-5 animate-fadeIn max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h3 className="text-xl font-semibold text-white">
                            {editMode ? 'Edit certification' : 'Add certification'}
                        </h3>
                        <p className="text-sm text-gray-400 mt-1">Fill out the certification details below.</p>
                    </div>
                    <button type="button" onClick={onClose} className="btn-ghost p-2">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Certification Name</label>
                            <input
                                value={form.name}
                                onChange={(event) => onFieldChange('name', event.target.value)}
                                className="input"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Organization</label>
                            <input
                                value={form.organization}
                                onChange={(event) => onFieldChange('organization', event.target.value)}
                                className="input"
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Issue Month + Year</label>
                            <input
                                type="month"
                                value={form.issueDate}
                                onChange={(event) => onFieldChange('issueDate', event.target.value)}
                                className="input"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Expiration Month + Year</label>
                            <input
                                type="month"
                                value={form.expirationDate}
                                onChange={(event) => onFieldChange('expirationDate', event.target.value)}
                                className="input"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Certification ID</label>
                            <input
                                value={form.certificationId}
                                onChange={(event) => onFieldChange('certificationId', event.target.value)}
                                className="input"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Certification URL</label>
                            <input
                                type="url"
                                value={form.certificationUrl}
                                onChange={(event) => onFieldChange('certificationUrl', event.target.value)}
                                className="input"
                                placeholder="https://"
                            />
                        </div>
                    </div>

                    {/* File upload */}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            Certificate File <span className="text-gray-500 font-normal">(optional — PDF or image)</span>
                        </label>

                        {/* Existing file preview */}
                        {!selectedFile && form.fileUrl && (
                            <div className="mb-3 p-3 rounded-lg border border-gray-700 bg-gray-900/50 flex items-center gap-3">
                                {isPdf(form.fileUrl) ? (
                                    <>
                                        <FileText className="h-5 w-5 text-red-400 shrink-0" />
                                        <span className="text-sm text-gray-300 flex-1 truncate">Current file (PDF)</span>
                                        <a
                                            href={form.fileUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 text-sm shrink-0"
                                        >
                                            <ExternalLink className="h-3.5 w-3.5" /> View
                                        </a>
                                    </>
                                ) : isImage(form.fileUrl) ? (
                                    <>
                                        <img
                                            src={form.fileUrl}
                                            alt="Certificate"
                                            className="h-10 w-10 rounded object-cover border border-gray-700 shrink-0"
                                        />
                                        <span className="text-sm text-gray-300 flex-1 truncate">Current file (image)</span>
                                        <a
                                            href={form.fileUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 text-sm shrink-0"
                                        >
                                            <ExternalLink className="h-3.5 w-3.5" /> View
                                        </a>
                                    </>
                                ) : null}
                                <button
                                    type="button"
                                    onClick={() => onFieldChange('fileUrl', '')}
                                    className="text-gray-500 hover:text-red-400 shrink-0"
                                    title="Remove file"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        )}

                        {/* New file selected preview */}
                        {selectedFile && (
                            <div className="mb-3 p-3 rounded-lg border border-indigo-700/50 bg-indigo-900/20 flex items-center gap-3">
                                {selectedFile.type === 'application/pdf' ? (
                                    <FileText className="h-5 w-5 text-red-400 shrink-0" />
                                ) : (
                                    <img
                                        src={URL.createObjectURL(selectedFile)}
                                        alt="Preview"
                                        className="h-10 w-10 rounded object-cover border border-gray-700 shrink-0"
                                    />
                                )}
                                <span className="text-sm text-gray-300 flex-1 truncate">{selectedFile.name}</span>
                                <button
                                    type="button"
                                    onClick={() => onFileChange(null)}
                                    className="text-gray-500 hover:text-red-400 shrink-0"
                                    title="Remove selected file"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        )}

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            className="hidden"
                            onChange={(e) => onFileChange(e.target.files[0] || null)}
                        />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="btn-secondary px-4 py-2 text-sm"
                        >
                            {form.fileUrl || selectedFile ? 'Replace file' : 'Upload file'}
                        </button>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={onClose} className="btn-secondary px-4 py-2">
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary px-4 py-2 flex items-center gap-2" disabled={isUploading}>
                            {isUploading && <Loader2 className="h-4 w-4 animate-spin" />}
                            {editMode ? 'Save changes' : 'Save certification'}
                        </button>
                    </div>
                </form>
            </div>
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

            toast.success(variables.successMessage || res.data?.message || 'Skills & interests updated successfully');
        },
        onError: (err, variables) => {
            if (variables?.previousState) {
                setSettingsState(variables.previousState);
                setBioDraft(variables.previousState.general.bio);
            }
            toast.error(err.userMessage || variables?.errorMessage || 'Failed to update skills & interests');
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
            errorMessage: 'Failed to update general information',
        });
    };

    const toggleOpportunityType = (option) => {
        const exists = settingsState.general.opportunityTypes.includes(option);
        if (!exists && settingsState.general.opportunityTypes.length >= 3) {
            toast.warning('You can select up to 3 opportunity types.');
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
            successMessage: exists
                ? 'Opportunity type removed successfully.'
                : 'Opportunity type added successfully.',
            errorMessage: exists
                ? 'Failed to remove opportunity type'
                : 'Failed to add opportunity type',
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
            successMessage: exists ? 'Skill removed successfully.' : 'Skill added successfully.',
            errorMessage: exists ? 'Failed to remove skill' : 'Failed to add skill',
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
            successMessage: 'Bio updated successfully.',
            errorMessage: 'Failed to update bio',
        });
    };

    const addTechnologySkill = () => {
        if (!selectedTechnologySkill) return;
        if (settingsState.experience.technologySkills.some((skill) => skill.name === selectedTechnologySkill)) {
            toast.info('That technology skill is already in the list.');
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
            successMessage: 'Technology skill added successfully.',
            errorMessage: 'Failed to add technology skill',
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
            successMessage: 'Technology skill updated successfully.',
            errorMessage: 'Failed to update technology skill',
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
            successMessage: 'Technology skill removed successfully.',
            errorMessage: 'Failed to remove technology skill',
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

    const openCertificationModal = () => {
        setCertificationForm(DEFAULT_CERTIFICATION_FORM);
        setEditingCertId(null);
        setCertificationFile(null);
        setShowCertificationModal(true);
    };

    const openEditCertificationModal = (cert) => {
        setCertificationForm({ ...DEFAULT_CERTIFICATION_FORM, ...cert });
        setEditingCertId(cert.id);
        setCertificationFile(null);
        setShowCertificationModal(true);
    };

    const closeCertificationModal = () => {
        setShowCertificationModal(false);
        setCertificationForm(DEFAULT_CERTIFICATION_FORM);
        setEditingCertId(null);
        setCertificationFile(null);
    };

    const handleCertificationFieldChange = (field, value) => {
        setCertificationForm((current) => ({
            ...current,
            [field]: value,
        }));
    };

    const handleCertificationSubmit = async (event) => {
        event.preventDefault();
        let fileUrl = certificationForm.fileUrl;

        if (certificationFile) {
            try {
                setIsUploadingCertFile(true);
                const res = await usersApi.uploadCertificateFile(certificationFile);
                fileUrl = res.data.file_url;
            } catch (err) {
                toast.error(err.userMessage || 'Failed to upload file');
                setIsUploadingCertFile(false);
                return;
            } finally {
                setIsUploadingCertFile(false);
            }
        }

        const certData = { ...certificationForm, fileUrl };

        if (editingCertId) {
            persistSkillsInterests({
                nextState: {
                    ...settingsState,
                    certifications: settingsState.certifications.map((c) =>
                        c.id === editingCertId ? { ...certData, id: editingCertId } : c
                    ),
                },
                successMessage: 'Certification updated successfully.',
                errorMessage: 'Failed to update certification',
                closeCertificationModal: true,
            });
        } else {
            persistSkillsInterests({
                nextState: {
                    ...settingsState,
                    certifications: [
                        {
                            id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                            ...certData,
                        },
                        ...settingsState.certifications,
                    ],
                },
                successMessage: 'Certification added successfully.',
                errorMessage: 'Failed to add certification',
                closeCertificationModal: true,
            });
        }
    };

    const deleteCertification = (id) => {
        persistSkillsInterests({
            nextState: {
                ...settingsState,
                certifications: settingsState.certifications.filter((certification) => certification.id !== id),
            },
            successMessage: 'Certification removed successfully.',
            errorMessage: 'Failed to remove certification',
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap gap-2 border-b border-gray-800 pb-2">
                {SKILLS_INTERESTS_SUB_TABS.map((item) => (
                    <button
                        key={item}
                        type="button"
                        onClick={() => setSubTab(item)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                            subTab === item
                                ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/40'
                                : 'text-gray-500 border border-transparent hover:text-gray-300 hover:border-gray-800'
                        }`}
                    >
                        {item}
                    </button>
                ))}
            </div>

            {isLoading && (
                <div className="card p-6 flex items-center gap-3 text-sm text-gray-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading skills and interests...
                </div>
            )}

            {!isLoading && subTab === 'General' && (
                <SkillsInterestsGeneralTab
                    data={settingsState.general}
                    bioDraft={bioDraft}
                    onActivityChange={(value) => updateGeneralField('hackingActivityFrequency', value, 'Hacking activity frequency updated successfully.')}
                    onExperienceLevelChange={(value) => updateGeneralField('experienceLevel', value, 'Experience level updated successfully.')}
                    onCollaborationChange={(value) => updateGeneralField('openToCollaboration', value, 'Collaboration preference updated successfully.')}
                    onToggleOpportunityType={toggleOpportunityType}
                    onToggleSkill={toggleGeneralSkill}
                    onBioChange={setBioDraft}
                    onBioBlur={handleBioBlur}
                />
            )}

            {!isLoading && subTab === 'Experience' && (
                <SkillsInterestsExperienceTab
                    data={settingsState.experience}
                    selectedTechnologySkill={selectedTechnologySkill}
                    onSelectedTechnologySkillChange={setSelectedTechnologySkill}
                    onAddTechnologySkill={addTechnologySkill}
                    onUpdateTechnologySkillProficiency={updateTechnologySkillProficiency}
                    onRemoveTechnologySkill={removeTechnologySkill}
                    selectedAssetType={selectedAssetType}
                    onSelectedAssetTypeChange={setSelectedAssetType}
                    onAddAssetType={() => {
                        addExperienceListItem({
                            field: 'assetTypes',
                            value: selectedAssetType,
                            duplicateMessage: 'That asset type is already in the list.',
                            successMessage: 'Asset type added successfully.',
                            errorMessage: 'Failed to add asset type',
                            clearSelection: 'asset',
                        });
                    }}
                    onRemoveAssetType={(value) => removeExperienceListItem('assetTypes', value, 'Asset type removed successfully.', 'Failed to remove asset type')}
                    selectedVulnerabilityType={selectedVulnerabilityType}
                    onSelectedVulnerabilityTypeChange={setSelectedVulnerabilityType}
                    onAddVulnerabilityType={() => {
                        addExperienceListItem({
                            field: 'vulnerabilityTypes',
                            value: selectedVulnerabilityType,
                            duplicateMessage: 'That vulnerability type is already in the list.',
                            successMessage: 'Vulnerability type added successfully.',
                            errorMessage: 'Failed to add vulnerability type',
                            clearSelection: 'vulnerability',
                        });
                    }}
                    onRemoveVulnerabilityType={(value) => removeExperienceListItem('vulnerabilityTypes', value, 'Vulnerability type removed successfully.', 'Failed to remove vulnerability type')}
                />
            )}

            {!isLoading && subTab === 'Certifications' && (
                <CertificationsTab
                    certifications={settingsState.certifications}
                    onOpenModal={openCertificationModal}
                    onEditCertification={openEditCertificationModal}
                    onDeleteCertification={deleteCertification}
                />
            )}

            {showCertificationModal && (
                <CertificationModal
                    form={certificationForm}
                    onFieldChange={handleCertificationFieldChange}
                    onClose={closeCertificationModal}
                    onSubmit={handleCertificationSubmit}
                    editMode={editingCertId !== null}
                    selectedFile={certificationFile}
                    onFileChange={setCertificationFile}
                    isUploading={isUploadingCertFile}
                />
            )}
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
        <div className="space-y-6">
            <div className="card p-6 space-y-5">
                <div>
                    <h3 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>Appearance</h3>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-3)' }}>
                        Choose how Cypher looks to you. Your preference is saved locally.
                    </p>
                </div>

                {/* Theme picker cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {THEME_OPTIONS.map(({ value, label, icon: Icon, desc }) => {
                        const active = theme === value;
                        return (
                            <button
                                key={value}
                                id={`theme-option-${value}`}
                                onClick={() => setTheme(value)}
                                className="relative flex flex-col items-start gap-3 p-4 rounded-xl text-left transition-all duration-150"
                                style={{
                                    background: active ? 'rgba(94,106,210,0.1)' : 'var(--surface)',
                                    border: active
                                        ? '1.5px solid rgba(94,106,210,0.5)'
                                        : '1.5px solid var(--border)',
                                    cursor: 'pointer',
                                }}
                            >
                                {/* Preview swatch */}
                                <div
                                    className="w-full h-16 rounded-lg overflow-hidden"
                                    style={{ border: '1px solid var(--border)' }}
                                >
                                    {value === 'dark' && (
                                        <div className="h-full w-full flex gap-1 p-2" style={{ background: '#08090a' }}>
                                            <div className="w-8 h-full rounded" style={{ background: '#0f1011', border: '1px solid rgba(255,255,255,0.06)' }} />
                                            <div className="flex-1 flex flex-col gap-1">
                                                <div className="h-2 w-3/4 rounded" style={{ background: '#191a1b' }} />
                                                <div className="h-2 w-1/2 rounded" style={{ background: '#28282c' }} />
                                                <div className="h-2 w-2/3 rounded mt-1" style={{ background: '#5e6ad2', opacity: 0.7 }} />
                                            </div>
                                        </div>
                                    )}
                                    {value === 'light' && (
                                        <div className="h-full w-full flex gap-1 p-2" style={{ background: '#EEF0F6' }}>
                                            <div className="w-8 h-full rounded" style={{ background: '#FFFFFF', border: '1px solid rgba(94,106,210,0.12)' }} />
                                            <div className="flex-1 flex flex-col gap-1">
                                                <div className="h-2 w-3/4 rounded" style={{ background: '#F4F5FA' }} />
                                                <div className="h-2 w-1/2 rounded" style={{ background: '#E4E6F0' }} />
                                                <div className="h-2 w-2/3 rounded mt-1" style={{ background: '#5e6ad2', opacity: 0.75 }} />
                                            </div>
                                        </div>
                                    )}
                                    {value === 'system' && (
                                        <div className="h-full w-full flex">
                                            <div className="w-1/2 h-full flex gap-1 p-2" style={{ background: '#08090a' }}>
                                                <div className="flex-1 flex flex-col gap-1">
                                                    <div className="h-2 w-3/4 rounded" style={{ background: '#191a1b' }} />
                                                    <div className="h-2 w-1/2 rounded" style={{ background: '#28282c' }} />
                                                </div>
                                            </div>
                                            <div className="w-1/2 h-full flex gap-1 p-2" style={{ background: '#EEF0F6' }}>
                                                <div className="flex-1 flex flex-col gap-1">
                                                    <div className="h-2 w-3/4 rounded" style={{ background: '#F4F5FA' }} />
                                                    <div className="h-2 w-1/2 rounded" style={{ background: '#E4E6F0' }} />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Label row */}
                                <div className="flex items-center justify-between w-full">
                                    <div className="flex items-center gap-2">
                                        <Icon className="h-4 w-4" style={{ color: active ? '#7170ff' : 'var(--text-3)' }} />
                                        <span className="text-sm" style={{ color: active ? '#f7f8f8' : 'var(--text-2)', fontWeight: active ? 510 : 400 }}>
                                            {label}
                                        </span>
                                    </div>
                                    {/* Active dot */}
                                    <div
                                        className="h-4 w-4 rounded-full flex items-center justify-center transition-all"
                                        style={{
                                            background: active ? '#5e6ad2' : 'transparent',
                                            border: active ? '1.5px solid #5e6ad2' : '1.5px solid var(--border)',
                                        }}
                                    >
                                        {active && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                                    </div>
                                </div>

                                <p className="text-xs" style={{ color: 'var(--text-4)' }}>{desc}</p>
                            </button>
                        );
                    })}
                </div>

                {/* Current status pill */}
                <div className="flex items-center gap-2 pt-1">
                    <div className="h-1.5 w-1.5 rounded-full" style={{ background: '#5e6ad2' }} />
                    <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                        Currently using <span style={{ color: 'var(--text-2)', fontWeight: 510 }}>{THEME_OPTIONS.find(o => o.value === theme)?.label}</span> mode
                    </p>
                </div>
            </div>
        </div>
    );
}

const ALL_TABS = ['Profile', 'Security', 'Verification', 'Skills & Interests', 'Appearance'];

export default function Settings() {
    const { user } = useAuthStore();
    const [tab, setTab] = useState('Profile');

    const TABS = user?.user_type === 'RESEARCHER'
        ? ALL_TABS
        : ALL_TABS.filter((item) => item !== 'Skills & Interests');

    useEffect(() => {
        if (user?.user_type !== 'RESEARCHER' && tab === 'Skills & Interests') {
            setTab('Profile');
        }
    }, [tab, user?.user_type]);

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-white">Settings</h1>

            <div className="flex gap-1 border-b border-gray-800">
                {TABS.map((t) => (
                    <button
                        key={t}
                        onClick={() => setTab(t)}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${
                            tab === t
                                ? 'text-indigo-400 border-b-2 border-indigo-400'
                                : 'text-gray-500 hover:text-gray-300'
                        }`}
                    >
                        {t}
                    </button>
                ))}
            </div>

            {tab === 'Profile'      && <ProfileSection user={user} />}
            {tab === 'Security'     && <SecuritySection user={user} />}
            {tab === 'Verification' && <KYCSection user={user} />}
            {tab === 'Skills & Interests' && <SkillsInterestsSection user={user} />}
            {tab === 'Appearance'   && <AppearanceSection />}
        </div>
    );
}
