import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authApi } from '../../api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Loader2, Lock, KeyRound, Building2, UserRound, AlertCircle } from 'lucide-react';
import BorderGlow from '../../components/BorderGlow';
import { toast } from 'react-toastify';

// ── Schema ──────────────────────────────────────────────────────────────────
// invitation_token is included in the schema so the refine can see it
const registerSchema = z.object({
    email: z.string().email('Invalid email'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    full_name: z.string().min(2, 'Full name is required'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    user_type: z.enum(['RESEARCHER', 'ORG_MEMBER']),
    alias: z.string().optional(),
    org_name: z.string().optional(),
    invitation_code: z.string().optional(),
    invitation_token: z.string().optional(),   // magic link token from URL
    tos_accepted: z.literal(true, { errorMap: () => ({ message: 'You must accept the Terms of Service' }) }),
}).refine((data) => {
    if (data.user_type === 'ORG_MEMBER') {
        // any one of these is enough to satisfy the org requirement
        return !!data.org_name || !!data.invitation_code || !!data.invitation_token;
    }
    return true;
}, {
    message: 'Organization name or Invitation code is required',
    path: ['org_name'],
});

// ── Component ────────────────────────────────────────────────────────────────
export default function Register() {
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Read magic-link token and pre-filled hints from URL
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

    // Keep hidden field in sync if URL params are available on first render
    useEffect(() => {
        if (urlToken) setValue('invitation_token', urlToken);
        if (urlCode)  setValue('invitation_code',  urlCode);
        if (urlEmail) setValue('email',             urlEmail);
        if (hasInviteFromUrl) setValue('user_type', 'ORG_MEMBER');
    }, [urlToken, urlCode, urlEmail, hasInviteFromUrl, setValue]);

    const watchUserType  = watch('user_type');
    const watchOrgName   = watch('org_name');
    const watchInvCode   = watch('invitation_code');

    const onSubmit = async (data) => {
        // Remove empty optionals so they don't confuse the backend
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
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <BorderGlow
                animated
                borderRadius={16}
                glowRadius={50}
                glowIntensity={1.1}
                edgeSensitivity={25}
                coneSpread={22}
                className="max-w-xl w-full"
            >
            <div className="space-y-8 p-8">

                {/* Header */}
                <div className="text-center">
                    <div className="mx-auto h-12 w-12 bg-indigo-600 rounded-xl items-center justify-center flex mb-4">
                        <Shield className="h-6 w-6 text-white" />
                    </div>
                    <h2 className="text-3xl font-extrabold text-white">Join Cypher</h2>
                    <p className="mt-2 text-sm text-gray-400">
                        Already have an account?{' '}
                        <Link to="/login" className="text-indigo-400 hover:text-indigo-300">Sign in</Link>
                    </p>
                </div>

                {/* Invitation banner */}
                {hasInviteFromUrl && (
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-teal-500/10 border border-teal-500/30 text-sm">
                        <KeyRound className="h-5 w-5 text-teal-400 shrink-0" />
                        <p className="text-teal-300">
                            You've been invited to join an organization. Complete registration below to accept.
                        </p>
                    </div>
                )}

                <form className="mt-4 space-y-6" onSubmit={handleSubmit(onSubmit)}>

                    {/* Hidden field so Zod sees invitation_token */}
                    <input type="hidden" {...register('invitation_token')} />

                    {/* Account Type selector — hidden when invited via URL */}
                    {!hasInviteFromUrl && (
                        <div className="grid grid-cols-2 gap-4">
                            <label className={`cursor-pointer border rounded-lg p-4 flex flex-col items-center gap-2 transition-all ${watchUserType === 'RESEARCHER' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-gray-700 bg-gray-800 text-gray-400'}`}>
                                <input type="radio" value="RESEARCHER" {...register('user_type')} className="sr-only" />
                                <UserRound className="h-6 w-6" />
                                <span className="font-medium">Researcher</span>
                                <span className="text-xs text-center opacity-70">Hunt bugs, earn bounties</span>
                            </label>
                            <label className={`cursor-pointer border rounded-lg p-4 flex flex-col items-center gap-2 transition-all ${watchUserType === 'ORG_MEMBER' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-gray-700 bg-gray-800 text-gray-400'}`}>
                                <input type="radio" value="ORG_MEMBER" {...register('user_type')} className="sr-only" />
                                <Building2 className="h-6 w-6" />
                                <span className="font-medium">Organization</span>
                                <span className="text-xs text-center opacity-70">Host programs, manage security</span>
                            </label>
                        </div>
                    )}

                    {/* Personal Info */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
                            <input {...register('full_name')} className="input" placeholder="John Doe" />
                            {errors.full_name && <p className="mt-1 text-sm text-red-500">{errors.full_name.message}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Username</label>
                            <input {...register('username')} className="input" placeholder="johndoe123" />
                            {errors.username && <p className="mt-1 text-sm text-red-500">{errors.username.message}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                            <div className="relative">
                                <input
                                    {...register('email')}
                                    type="email"
                                    className={`input ${urlEmail ? 'pr-8 opacity-80 cursor-not-allowed' : ''}`}
                                    placeholder="you@example.com"
                                    readOnly={!!urlEmail}
                                />
                                {urlEmail && (
                                    <Lock className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                                )}
                            </div>
                            {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
                            <input {...register('password')} type="password" className="input" placeholder="••••••••" />
                            {errors.password && <p className="mt-1 text-sm text-red-500">{errors.password.message}</p>}
                        </div>
                    </div>

                    {/* Researcher alias */}
                    {watchUserType === 'RESEARCHER' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">
                                Hacker Alias <span className="text-gray-500">(optional)</span>
                            </label>
                            <input {...register('alias')} className="input" placeholder="Your public hacker handle" />
                        </div>
                    )}

                    {/* Organization section */}
                    {watchUserType === 'ORG_MEMBER' && (
                        <div className="p-5 bg-gray-800/50 rounded-xl space-y-4 border border-gray-700">
                            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-indigo-400" />
                                Organization Details
                            </h4>

                            {/* Magic link — no manual entry needed */}
                            {urlToken ? (
                                <div className="flex items-center gap-2 text-xs text-teal-400 bg-teal-900/20 rounded-lg px-3 py-2">
                                    <KeyRound className="h-3.5 w-3.5 shrink-0" />
                                    Joining via invitation link — no extra details needed.
                                </div>
                            ) : (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-1">
                                            Organization Name <span className="text-gray-500">(Create new)</span>
                                        </label>
                                        <input
                                            {...register('org_name')}
                                            className="input"
                                            placeholder="Acme Corp"
                                            disabled={!!watchInvCode}
                                        />
                                        {errors.org_name && (
                                            <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
                                                <AlertCircle className="h-3.5 w-3.5" />
                                                {errors.org_name.message}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex items-center">
                                        <div className="flex-1 border-t border-gray-700" />
                                        <span className="px-3 text-xs text-gray-500 font-medium">OR JOIN EXISTING</span>
                                        <div className="flex-1 border-t border-gray-700" />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-1 flex items-center gap-1.5">
                                            <KeyRound className="h-3.5 w-3.5 text-teal-400" />
                                            Invitation Code
                                        </label>
                                        <input
                                            {...register('invitation_code')}
                                            className="input font-mono tracking-widest"
                                            placeholder="e.g. A3BX9K2FPQ"
                                            disabled={!!watchOrgName}
                                            style={{ textTransform: 'uppercase' }}
                                            onChange={(e) => setValue('invitation_code', e.target.value.toUpperCase())}
                                        />
                                        <p className="mt-1 text-xs text-gray-500">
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
                            className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-800 text-indigo-600"
                        />
                        <label htmlFor="tos" className="text-sm text-gray-400">
                            I agree to the{' '}
                            <Link to="/terms" className="text-indigo-400 hover:underline">Terms of Service</Link>
                            {' '}and{' '}
                            <Link to="/privacy" className="text-indigo-400 hover:underline">Privacy Policy</Link>
                        </label>
                    </div>
                    {errors.tos_accepted && <p className="text-sm text-red-500">{errors.tos_accepted.message}</p>}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center btn-primary py-2.5"
                    >
                        {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Create Account'}
                    </button>
                </form>
            </div>
            </BorderGlow>
        </div>
    );
}
