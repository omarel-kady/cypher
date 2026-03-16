import { useState, useRef } from 'react';
import { authApi, usersApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, CheckCircle, QrCode, Upload } from 'lucide-react';
import { toast } from 'react-toastify';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// ── Schemas ──────────────────────────────────────────────────────────────────
const profileSchema = z.object({
    full_name: z.string().min(1, 'Name is required'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    phone_number: z.string().optional(),
});

const passwordSchema = z.object({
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
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                    <input value={user?.email || ''} disabled className="input opacity-50 cursor-not-allowed" />
                </div>
                <button type="submit" disabled={mutation.isPending} className="btn-primary px-4 py-2 flex items-center gap-2">
                    {mutation.isPending && <Loader2 className="animate-spin h-4 w-4" />}
                    Save changes
                </button>
            </form>
        </div>
    );
}

// ── Section: Security ─────────────────────────────────────────────────────────
const MFA_METHODS = [
    { value: 'TOTP', label: 'Authenticator App', description: 'Use Google Authenticator, Authy, or similar' },
    { value: 'EMAIL', label: 'Email OTP', description: 'Receive a one-time code via email' },
    { value: 'SMS', label: 'SMS OTP', description: 'Receive a one-time code via text message' },
];

function SecuritySection({ user }) {
    const [mfaSetup, setMfaSetup] = useState(null); // { totp_uri, secret }
    const [mfaEnabled, setMfaEnabled] = useState(user?.mfa_enabled || false);
    const [selectedMethod, setSelectedMethod] = useState('TOTP');

    const pwForm = useForm({ resolver: zodResolver(passwordSchema) });
    const mfaForm = useForm({ resolver: zodResolver(mfaConfirmSchema) });

    const pwMutation = useMutation({
        mutationFn: (data) => usersApi.updateMe({ new_password: data.new_password }),
        onSuccess: () => { toast.success('Password updated'); pwForm.reset(); },
        onError: (err) => toast.error(err.userMessage || 'Password update failed'),
    });

    const enableMfaMutation = useMutation({
        mutationFn: () => authApi.enableMfa(),
        onSuccess: (res) => setMfaSetup(res.data),
        onError: (err) => toast.error(err.userMessage || 'Failed to enable MFA'),
    });

    const enableMfaEmailMutation = useMutation({
        mutationFn: () => authApi.enableMfaEmail(),
        onSuccess: () => { setMfaEnabled(true); toast.success('Email 2FA enabled'); },
        onError: (err) => toast.error(err.userMessage || 'Failed to enable Email 2FA'),
    });

    const enableMfaSmsMutation = useMutation({
        mutationFn: () => authApi.enableMfaSms(),
        onSuccess: () => { setMfaEnabled(true); toast.success('SMS 2FA enabled'); },
        onError: (err) => toast.error(err.userMessage || 'Failed to enable SMS 2FA'),
    });

    const confirmMfaMutation = useMutation({
        mutationFn: (data) => authApi.confirmMfa(data.otp_code),
        onSuccess: () => { setMfaEnabled(true); setMfaSetup(null); toast.success('2FA enabled'); },
        onError: (err) => toast.error(err.userMessage || 'Invalid OTP code'),
    });

    const handleEnableMfa = () => {
        if (selectedMethod === 'TOTP') {
            enableMfaMutation.mutate();
        } else if (selectedMethod === 'EMAIL') {
            enableMfaEmailMutation.mutate();
        } else if (selectedMethod === 'SMS') {
            if (!user?.phone_number) {
                toast.warning('Add a phone number in your profile before enabling SMS 2FA');
                return;
            }
            enableMfaSmsMutation.mutate();
        }
    };

    const isEnabling = enableMfaMutation.isPending || enableMfaEmailMutation.isPending || enableMfaSmsMutation.isPending;

    return (
        <div className="space-y-6">
            {/* Change password */}
            <div className="card p-6 space-y-4">
                <h3 className="text-lg font-semibold text-white">Change Password</h3>
                <form onSubmit={pwForm.handleSubmit((d) => pwMutation.mutate(d))} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">New password</label>
                        <input {...pwForm.register('new_password')} type="password" className="input" placeholder="••••••••" />
                        {pwForm.formState.errors.new_password && (
                            <p className="mt-1 text-xs text-red-500">{pwForm.formState.errors.new_password.message}</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Confirm password</label>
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

            {/* 2FA */}
            <div className="card p-6 space-y-4">
                <h3 className="text-lg font-semibold text-white">Two-Factor Authentication</h3>
                {mfaEnabled ? (
                    <div className="flex items-center gap-2 text-green-400">
                        <CheckCircle className="h-5 w-5" />
                        <span>2FA is enabled on your account</span>
                    </div>
                ) : mfaSetup ? (
                    <div className="space-y-4">
                        <p className="text-sm text-gray-400">
                            Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.),
                            then enter the 6-digit code to confirm.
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
                        <form onSubmit={mfaForm.handleSubmit((d) => confirmMfaMutation.mutate(d))} className="flex gap-3 items-start">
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
                            <button type="submit" disabled={confirmMfaMutation.isPending} className="btn-primary px-4 py-2 flex items-center gap-2">
                                {confirmMfaMutation.isPending && <Loader2 className="animate-spin h-4 w-4" />}
                                Confirm
                            </button>
                        </form>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <p className="text-sm text-gray-400">
                            Add an extra layer of security to your account.
                        </p>
                        <div className="space-y-2">
                            {MFA_METHODS.map((method) => (
                                <label
                                    key={method.value}
                                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                                        selectedMethod === method.value
                                            ? 'border-indigo-500 bg-indigo-500/10'
                                            : 'border-gray-700 hover:border-gray-600'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="mfa_method"
                                        value={method.value}
                                        checked={selectedMethod === method.value}
                                        onChange={() => setSelectedMethod(method.value)}
                                        className="mt-0.5"
                                    />
                                    <div>
                                        <p className="text-sm font-medium text-white">{method.label}</p>
                                        <p className="text-xs text-gray-500">{method.description}</p>
                                    </div>
                                </label>
                            ))}
                        </div>
                        <button
                            onClick={handleEnableMfa}
                            disabled={isEnabling}
                            className="btn-primary px-4 py-2 flex items-center gap-2"
                        >
                            {isEnabling
                                ? <Loader2 className="animate-spin h-4 w-4" />
                                : <QrCode className="h-4 w-4" />
                            }
                            Enable 2FA
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Section: Documents ────────────────────────────────────────────────────────
const STATUS_STYLES = {
    PENDING: 'bg-yellow-500/20 text-yellow-400',
    APPROVED: 'bg-green-500/20 text-green-400',
    REJECTED: 'bg-red-500/20 text-red-400',
};

function DocumentsSection() {
    const fileRef = useRef(null);
    const [docType, setDocType] = useState('NATIONAL_ID');
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['my-documents'],
        queryFn: () => usersApi.getMyDocuments().then((r) => r.data),
    });

    const uploadMutation = useMutation({
        mutationFn: (file) => usersApi.uploadDocument(docType, file),
        onSuccess: () => {
            toast.success('Document uploaded');
            queryClient.invalidateQueries({ queryKey: ['my-documents'] });
        },
        onError: (err) => toast.error(err.userMessage || 'Upload failed'),
    });

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) uploadMutation.mutate(file);
        e.target.value = '';
    };

    return (
        <div className="card p-6 space-y-4">
            <h3 className="text-lg font-semibold text-white">Verification Documents</h3>
            <p className="text-sm text-gray-400">
                Upload a government-issued ID for identity verification. Required to access paid programs.
            </p>

            <div className="flex gap-3 items-center">
                <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="input w-48"
                >
                    <option value="NATIONAL_ID">National ID</option>
                    <option value="PASSPORT">Passport</option>
                    <option value="DRIVERS_LICENSE">Driver's License</option>
                </select>
                <input ref={fileRef} type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg" onChange={handleFileChange} />
                <button
                    onClick={() => fileRef.current?.click()}
                    disabled={uploadMutation.isPending}
                    className="btn-primary px-4 py-2 flex items-center gap-2"
                >
                    {uploadMutation.isPending ? <Loader2 className="animate-spin h-4 w-4" /> : <Upload className="h-4 w-4" />}
                    Upload
                </button>
            </div>

            {isLoading ? (
                <Loader2 className="animate-spin h-5 w-5 text-indigo-400" />
            ) : data?.length > 0 ? (
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-gray-500 text-left border-b border-gray-800">
                            <th className="pb-2">Type</th>
                            <th className="pb-2">Status</th>
                            <th className="pb-2">Uploaded</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((doc) => (
                            <tr key={doc.document_id} className="border-b border-gray-800/50">
                                <td className="py-2 text-gray-300">{doc.document_type}</td>
                                <td className="py-2">
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[doc.status] || 'text-gray-400'}`}>
                                        {doc.status}
                                    </span>
                                </td>
                                <td className="py-2 text-gray-500">{new Date(doc.uploaded_at).toLocaleDateString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p className="text-gray-500 text-sm">No documents uploaded yet.</p>
            )}
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
const TABS = ['Profile', 'Security', 'Documents'];

export default function Settings() {
    const { user } = useAuthStore();
    const [tab, setTab] = useState('Profile');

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

            {tab === 'Profile' && <ProfileSection user={user} />}
            {tab === 'Security' && <SecuritySection user={user} />}
            {tab === 'Documents' && <DocumentsSection />}
        </div>
    );
}
