import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authApi } from '../../api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Loader2 } from 'lucide-react';
import BorderGlow from '../../components/BorderGlow';
import { toast } from 'react-toastify';
import PublicLayout from '../../layouts/PublicLayout';
import { ErrorMsg } from '../../components/common';

const schema = z.object({
    password: z.string()
        .min(10, 'Password must be at least 10 characters')
        .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
        .regex(/[a-z]/, 'Must contain at least one lowercase letter')
        .regex(/[0-9]/, 'Must contain at least one number'),
    confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
});

export default function ResetPassword() {
    const [isLoading, setIsLoading] = useState(false);
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token');

    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
    });

    if (!token) {
        return (
            <PublicLayout>
            <div className="min-h-screen flex items-center justify-center">
                <BorderGlow
                    animated
                    borderRadius={16}
                    glowRadius={50}
                    glowIntensity={1.1}
                    edgeSensitivity={25}
                    coneSpread={22}
                >
                <div className="p-8 text-center">
                    <p className="text-red-400 mb-4">Invalid or missing reset token.</p>
                    <Link to="/forgot-password" className="text-indigo-400 hover:text-indigo-300">
                        Request a new link
                    </Link>
                </div>
                </BorderGlow>
            </div>
            </PublicLayout>
        );
    }

    const onSubmit = async (data) => {
        try {
            setIsLoading(true);
            await authApi.resetPassword({ reset_token: token, new_password: data.password });
            toast.success('Password updated successfully');
            navigate('/login');
        } catch (err) {
            toast.error(err.userMessage || 'Reset failed. The link may have expired.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <PublicLayout>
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
                    <h2 className="text-3xl font-extrabold text-white">Set new password</h2>
                </div>

                <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">New password</label>
                            <input {...register('password')} type="password" className={`input ${errors.password ? 'border-red-500/50' : ''}`} placeholder="••••••••" />
                            <ErrorMsg message={errors.password?.message} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Confirm password</label>
                            <input {...register('confirmPassword')} type="password" className={`input ${errors.confirmPassword ? 'border-red-500/50' : ''}`} placeholder="••••••••" />
                            <ErrorMsg message={errors.confirmPassword?.message} />
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full flex justify-center btn-primary py-2.5"
                    >
                        {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Update password'}
                    </button>
                </form>
            </div>
            </BorderGlow>
        </div>
        </PublicLayout>
    );
}
