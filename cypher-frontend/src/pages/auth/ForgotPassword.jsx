import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Loader2, CheckCircle } from 'lucide-react';
import BorderGlow from '../../components/BorderGlow';
import { ScrollReveal } from '../../components/animation';
import PublicLayout from '../../layouts/PublicLayout';
import { ErrorMsg } from '../../components/common';
import { useTranslation } from 'react-i18next';

const schema = z.object({
    email: z.string().email('Invalid email address'),
});

export default function ForgotPassword() {
    const [isLoading, setIsLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const { t } = useTranslation();

    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
    });

    const onSubmit = async (data) => {
        try {
            setIsLoading(true);
            await authApi.forgotPassword(data.email);
            setSubmitted(true);
        } catch (_) {
            // Always show success to avoid email enumeration
            setSubmitted(true);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <PublicLayout>
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <ScrollReveal once={false} delay={0.1} distance={30}>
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
                    <h2 className="text-3xl font-extrabold text-white">{t('auth.forgotPassword.title')}</h2>
                    <p className="mt-2 text-sm text-gray-400">
                        {t('auth.forgotPassword.rememberIt')}{' '}<Link to="/login" className="text-indigo-400 hover:text-indigo-300">{t('auth.login.signIn')}</Link>
                    </p>
                </div>

                {submitted ? (
                    <div className="flex flex-col items-center gap-3 py-4 text-center">
                        <CheckCircle className="h-12 w-12 text-green-400" />
                        <p className="text-gray-300">
                            {t('auth.forgotPassword.successMsg')}
                        </p>
                        <Link to="/login" className="text-indigo-400 hover:text-indigo-300 text-sm mt-2">
                            {t('auth.forgotPassword.backToSignIn')}
                        </Link>
                    </div>
                ) : (
                    <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">{t('auth.forgotPassword.emailLabel')}</label>
                            <input {...register('email')} type="email" className={`input ${errors.email ? 'border-red-500/50' : ''}`} placeholder="you@example.com" />
                            <ErrorMsg message={errors.email?.message} />
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full flex justify-center btn-primary py-2.5"
                        >
                            {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : t('auth.forgotPassword.sendLink')}
                        </button>
                    </form>
                )}
            </div>
            </BorderGlow>
            </ScrollReveal>
        </div>
        </PublicLayout>
    );
}
