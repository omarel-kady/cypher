import { useState, useRef } from 'react';
import { authApi, usersApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, CheckCircle, QrCode, Phone, ShieldOff, MessageCircle, ShieldCheck, Clock, XCircle, ScanFace } from 'lucide-react';
import { toast } from 'react-toastify';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import KYCWizard from '../../components/kyc/KYCWizard';
import OrgDocumentsSection from '../../components/kyc/OrgDocumentsSection';
import { kycApi } from '../../api';

// ── Schemas ──────────────────────────────────────────────────────────────────
const profileSchema = z.object({
    full_name: z.string().min(1, 'Name is required'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    phone_number: z.string().optional(),
    bio: z.string().optional(),
    expertise_area: z.string().optional(),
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
            phone_number: user?.phone_number || '',
            bio: user?.researcher?.bio || '',
            expertise_area: user?.researcher?.expertise_area || '',
            notification_preference: user?.notification_preference || 'EMAIL',
        },
    });

    const mutation = useMutation({
        mutationFn: (data) => usersApi.updateMe(data),
        onSuccess: (res) => {
            setUser(res.data);
            toast.success('Profile updated');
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
                    <label className="block text-sm font-medium text-gray-300 mb-1">Phone number</label>
                    <input {...register('phone_number')} className="input" placeholder="+1 555 000 0000" />
                    <p className="mt-1 text-xs text-gray-500">Include country code (e.g. +1, +44). After saving, verify your number below.</p>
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
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Expertise Area</label>
                            <input {...register('expertise_area')} className="input" placeholder="e.g. Web, Mobile, Network, IoT" />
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

// ── Phone Verification Sub-component ─────────────────────────────────────────
function PhoneVerificationSection({ user }) {
    const { setUser } = useAuthStore();
    const [channel, setChannel] = useState('sms');
    const [codeSent, setCodeSent] = useState(false);
    const [otp, setOtp] = useState('');
    const [sending, setSending] = useState(false);
    const [checking, setChecking] = useState(false);
    const [verified, setVerified] = useState(user?.phone_verified || false);

    const sendCode = async () => {
        try {
            setSending(true);
            await authApi.phoneVerifySend(channel);
            setCodeSent(true);
            toast.info(`Verification code sent via ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}`);
        } catch (err) {
            toast.error(err.userMessage || 'Failed to send code');
        } finally {
            setSending(false);
        }
    };

    const checkCode = async () => {
        if (otp.length !== 6) { toast.error('Enter the 6-digit code'); return; }
        try {
            setChecking(true);
            await authApi.phoneVerifyCheck(otp);
            setVerified(true);
            setCodeSent(false);
            setOtp('');
            // Refresh user data to get phone_verified = true
            const res = await import('../../api').then(m => m.usersApi.getMe());
            setUser(res.data);
            toast.success('Phone number verified!');
        } catch (err) {
            toast.error(err.userMessage || 'Invalid or expired code');
        } finally {
            setChecking(false);
        }
    };

    if (!user?.phone_number) return null;

    return (
        <div className="card p-6 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Phone className="h-5 w-5 text-indigo-400" />
                    Phone Verification
                </h3>
                {verified && (
                    <span className="flex items-center gap-1 text-green-400 text-sm">
                        <CheckCircle className="h-4 w-4" /> Verified
                    </span>
                )}
            </div>

            <p className="text-sm text-gray-400">
                Verify <span className="text-white font-medium">{user.phone_number}</span> to use it for two-factor authentication.
            </p>

            {!verified && (
                <>
                    {/* Channel selection */}
                    <div className="flex gap-3">
                        {['sms', 'whatsapp'].map((ch) => (
                            <label
                                key={ch}
                                className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors text-sm ${
                                    channel === ch
                                        ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                        : 'border-gray-700 text-gray-400 hover:border-gray-600'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="phone_channel"
                                    value={ch}
                                    checked={channel === ch}
                                    onChange={() => setChannel(ch)}
                                    className="sr-only"
                                />
                                <MessageCircle className="h-4 w-4" />
                                {ch === 'whatsapp' ? 'WhatsApp' : 'SMS'}
                            </label>
                        ))}
                    </div>

                    {!codeSent ? (
                        <button onClick={sendCode} disabled={sending} className="btn-primary px-4 py-2 flex items-center gap-2">
                            {sending && <Loader2 className="animate-spin h-4 w-4" />}
                            Send verification code
                        </button>
                    ) : (
                        <div className="flex gap-3 items-center">
                            <input
                                type="text"
                                maxLength={6}
                                value={otp}
                                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                placeholder="000000"
                                className="input w-36 text-center tracking-widest text-lg"
                            />
                            <button onClick={checkCode} disabled={checking || otp.length !== 6} className="btn-primary px-4 py-2 flex items-center gap-2">
                                {checking && <Loader2 className="animate-spin h-4 w-4" />}
                                Verify
                            </button>
                            <button onClick={sendCode} disabled={sending} className="text-sm text-indigo-400 hover:text-indigo-300 disabled:opacity-50">
                                Resend
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

// ── Section: Security ─────────────────────────────────────────────────────────
const MFA_METHODS = [
    { value: 'TOTP', label: 'Authenticator App', description: 'Google Authenticator, Authy, or similar TOTP apps' },
    { value: 'EMAIL', label: 'Email OTP', description: 'Receive a one-time code via email' },
    { value: 'SMS', label: 'SMS', description: 'Receive a one-time code via text message' },
    { value: 'WHATSAPP', label: 'WhatsApp', description: 'Receive a one-time code via WhatsApp' },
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

    const enableWhatsAppMutation = useMutation({
        mutationFn: () => authApi.enableMfaWhatsapp(),
        onSuccess: () => { setMfaEnabled(true); toast.success('WhatsApp 2FA enabled'); },
        onError: (err) => toast.error(err.userMessage || 'Failed to enable WhatsApp 2FA'),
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
            if (!user?.phone_number) {
                toast.warning('Add and verify a phone number before enabling SMS 2FA');
                return;
            }
            enableSmsMutation.mutate();
        } else if (selectedMethod === 'WHATSAPP') {
            if (!user?.phone_number) {
                toast.warning('Add and verify a phone number before enabling WhatsApp 2FA');
                return;
            }
            enableWhatsAppMutation.mutate();
        }
    };

    const isEnabling =
        enableTotpMutation.isPending || enableEmailMutation.isPending ||
        enableSmsMutation.isPending || enableWhatsAppMutation.isPending;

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
                                const needsPhone = method.value === 'SMS' || method.value === 'WHATSAPP';
                                const phoneMissing = needsPhone && !user?.phone_number;
                                return (
                                    <label
                                        key={method.value}
                                        className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                                            phoneMissing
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
                                            onChange={() => !phoneMissing && setSelectedMethod(method.value)}
                                            disabled={phoneMissing}
                                            className="mt-0.5"
                                        />
                                        <div>
                                            <p className="text-sm font-medium text-white">{method.label}</p>
                                            <p className="text-xs text-gray-500">
                                                {phoneMissing ? 'Add a phone number first' : method.description}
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
const ALL_TABS = ['Profile', 'Security', 'Verification'];

export default function Settings() {
    const { user } = useAuthStore();
    const [tab, setTab] = useState('Profile');

    // All user types (including ORG_MEMBER) can access KYC identity verification
    const TABS = ALL_TABS;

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
        </div>
    );
}
