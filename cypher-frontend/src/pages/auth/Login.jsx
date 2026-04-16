import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi, usersApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Loader2 } from 'lucide-react';
import BorderGlow from '../../components/BorderGlow';
import { toast } from 'react-toastify';

const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
});

export default function Login() {
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const setToken = useAuthStore((s) => s.setToken);
    const setUser = useAuthStore((s) => s.setUser);

    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(loginSchema),
    });

    const dashboardMap = {
        RESEARCHER: '/researcher/dashboard',
        ORG_MEMBER: '/org/dashboard',
        STAFF: '/triage/queue',
        ADMIN: '/admin/dashboard',
    };

    const onSubmit = async (data) => {
        try {
            setIsLoading(true);
            const res = await authApi.login(data);
            if (res.data.mfa_required) {
                navigate('/mfa', { state: { sessionToken: res.data.session_token, mfaMethod: res.data.mfa_method || 'TOTP', phoneNumber: res.data.phone_number || null } });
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
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <BorderGlow
                animated
                borderRadius={16}
                glowRadius={50}
                glowIntensity={1.1}
                edgeSensitivity={25}
                coneSpread={22}
                className="max-w-md w-full"
            >
            <div className="space-y-8 p-8">
                <div className="text-center">
                    <div className="mx-auto h-12 w-12 bg-indigo-600 rounded-xl items-center justify-center flex mb-4">
                        <Shield className="h-6 w-6 text-white" />
                    </div>
                    <h2 className="text-3xl font-extrabold text-white">Sign in to Cypher</h2>
                    <p className="mt-2 text-sm text-gray-400">
                        Or <Link to="/register" className="text-indigo-400 hover:text-indigo-300">create a new account</Link>
                    </p>
                </div>

                <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Email address</label>
                            <input {...register('email')} type="email" className="input" placeholder="you@example.com" />
                            {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
                            <input {...register('password')} type="password" className="input" placeholder="••••••••" />
                            {errors.password && <p className="mt-1 text-sm text-red-500">{errors.password.message}</p>}
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="text-sm">
                            <Link to="/forgot-password" className="font-medium text-indigo-400 hover:text-indigo-300">
                                Forgot your password?
                            </Link>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center btn-primary py-2.5"
                    >
                        {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Sign in'}
                    </button>
                </form>
            </div>
            </BorderGlow>
        </div>
    );
}
