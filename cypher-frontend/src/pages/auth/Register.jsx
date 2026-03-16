import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../../api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

const registerSchema = z.object({
    email: z.string().email('Invalid email'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    full_name: z.string().min(2, 'Full name is required'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    user_type: z.enum(['RESEARCHER', 'ORG_MEMBER']),
    org_name: z.string().optional(),
    invitation_code: z.string().optional(),
    tos_accepted: z.literal(true, { errorMap: () => ({ message: 'You must accept the Terms of Service' }) }),
}).refine((data) => {
    // If org member, must provide either org_name OR invitation_code (but not both logic simplified for UI)
    if (data.user_type === 'ORG_MEMBER') {
        return !!data.org_name || !!data.invitation_code;
    }
    return true;
}, {
    message: "Organization name or Invitation code is required",
    path: ['org_name'],
});

export default function Register() {
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const [userType, setUserType] = useState('RESEARCHER');

    const { register, handleSubmit, watch, formState: { errors } } = useForm({
        resolver: zodResolver(registerSchema),
        defaultValues: { user_type: 'RESEARCHER' }
    });

    const watchUserType = watch('user_type');

    const onSubmit = async (data) => {
        // Clean up empty optional fields
        if (!data.org_name) delete data.org_name;
        if (!data.invitation_code) delete data.invitation_code;

        try {
            setIsLoading(true);
            await authApi.register(data);
            toast.success('Registration successful. Please check your email to verify your account.', { autoClose: false });
            navigate('/login');
        } catch (err) {
            toast.error(err.userMessage || 'Registration failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl w-full space-y-8 card p-8">
                <div className="text-center">
                    <div className="mx-auto h-12 w-12 bg-indigo-600 rounded-xl items-center justify-center flex mb-4">
                        <Shield className="h-6 w-6 text-white" />
                    </div>
                    <h2 className="text-3xl font-extrabold text-white">Join Cypher</h2>
                    <p className="mt-2 text-sm text-gray-400">
                        Already have an account? <Link to="/login" className="text-indigo-400 hover:text-indigo-300">Sign in</Link>
                    </p>
                </div>

                <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>

                    <div className="grid grid-cols-2 gap-4">
                        <label className={`cursor-pointer border rounded-lg p-4 flex flex-col items-center gap-2 transition-all ${watchUserType === 'RESEARCHER' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-gray-700 bg-gray-800 text-gray-400'
                            }`}>
                            <input type="radio" value="RESEARCHER" {...register('user_type')} className="sr-only" onClick={() => setUserType('RESEARCHER')} />
                            <Shield className="h-6 w-6" />
                            <span className="font-medium">Researcher</span>
                        </label>
                        <label className={`cursor-pointer border rounded-lg p-4 flex flex-col items-center gap-2 transition-all ${watchUserType === 'ORG_MEMBER' ? 'border-indigo-500 bg-indigo-500/10 text-white' : 'border-gray-700 bg-gray-800 text-gray-400'
                            }`}>
                            <input type="radio" value="ORG_MEMBER" {...register('user_type')} className="sr-only" onClick={() => setUserType('ORG_MEMBER')} />
                            <div className="h-6 w-6 flex items-center justify-center">🏢</div>
                            <span className="font-medium">Organization</span>
                        </label>
                    </div>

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
                            <input {...register('email')} type="email" className="input" placeholder="you@example.com" />
                            {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
                            <input {...register('password')} type="password" className="input" placeholder="••••••••" />
                            {errors.password && <p className="mt-1 text-sm text-red-500">{errors.password.message}</p>}
                        </div>
                    </div>

                    {watchUserType === 'ORG_MEMBER' && (
                        <div className="p-4 bg-gray-800/50 rounded-lg space-y-4 border border-gray-700">
                            <h4 className="text-sm font-medium text-white mb-2">Organization Details</h4>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Organization Name (Create New)</label>
                                <input {...register('org_name')} className="input" placeholder="Acme Corp" />
                                {errors.org_name && <p className="mt-1 text-sm text-red-500">{errors.org_name.message}</p>}
                            </div>
                            <div className="flex items-center">
                                <div className="flex-1 border-t border-gray-700"></div>
                                <span className="px-3 text-sm text-gray-500">OR</span>
                                <div className="flex-1 border-t border-gray-700"></div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Invitation Code (Join Existing)</label>
                                <input {...register('invitation_code')} className="input" placeholder="hex code" />
                            </div>
                        </div>
                    )}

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
        </div>
    );
}
