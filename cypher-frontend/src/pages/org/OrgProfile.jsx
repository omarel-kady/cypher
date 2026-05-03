import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { orgsApi } from '../../api';
import { PageHeader, LoadingSpinner, ErrorMsg } from '../../components/common';
import { PremiumCard } from '../../components/PremiumUI';
import { Building2, Globe, FileText, MapPin, Briefcase, ShieldCheck, Loader2, Shield, DollarSign, TrendingUp } from 'lucide-react';
import { toast } from 'react-toastify';
import { StaggerChildren } from '../../components/animation';

const orgSchema = z.object({
    name: z.string().min(1, 'Organization name is required'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    website: z.string().url('Invalid website URL').or(z.literal('')),
    industry: z.string().optional(),
    country: z.string().optional(),
});

export default function OrgProfile() {
    const queryClient = useQueryClient();

    const { data: org, isLoading, isError } = useQuery({
        queryKey: ['my-org'],
        queryFn: () => orgsApi.getMy().then(r => r.data),
    });

    const { data: stats } = useQuery({
        queryKey: ['orgStats'],
        queryFn: () => orgsApi.getStats().then(r => r.data),
    });

    const { register, handleSubmit, formState: { errors, isDirty }, reset } = useForm({
        resolver: zodResolver(orgSchema),
        values: {
            name: org?.name || '',
            description: org?.description || '',
            website: org?.website || '',
            industry: org?.industry || '',
            country: org?.country || '',
        },
    });

    const mutation = useMutation({
        mutationFn: (data) => orgsApi.update(org.organization_id, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['my-org']);
            toast.success('Organization profile updated');
            reset({}, { keepValues: true });
        },
        onError: (err) => {
            toast.error(err.userMessage || 'Failed to update organization profile');
        },
    });

    const onSubmit = (data) => {
        mutation.mutate(data);
    };

    if (isLoading) return <LoadingSpinner fullPage />;
    if (isError) return <ErrorMsg message="Could not load organization profile" />;

    return (
        <div className="pb-20 space-y-10">
            <PageHeader 
                title="Organization Profile" 
                subtitle="Manage your organization's public identity and metadata."
            />

            <StaggerChildren className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-10">
                    <PremiumCard title="Identity Parameters" icon={Building2}>
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">
                                        Organization Name
                                    </label>
                                    <div className="relative">
                                        <Building2 className="absolute left-5 top-1/2 -translate-y-1/2 text-indigo-500/50" size={18} />
                                        <input 
                                            {...register('name')} 
                                            className={`w-full bg-black/60 border border-white/10 rounded-3xl p-5 pl-14 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800 ${errors.name ? 'border-red-500/50' : ''}`} 
                                            placeholder="CYPHER LABS"
                                        />
                                    </div>
                                    <ErrorMsg message={errors.name?.message} />
                                </div>

                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">
                                        Corporate Website
                                    </label>
                                    <div className="relative">
                                        <Globe className="absolute left-5 top-1/2 -translate-y-1/2 text-indigo-500/50" size={18} />
                                        <input 
                                            {...register('website')} 
                                            className={`w-full bg-black/60 border border-white/10 rounded-3xl p-5 pl-14 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800 ${errors.website ? 'border-red-500/50' : ''}`} 
                                            placeholder="HTTPS://CYPHER.IO"
                                        />
                                    </div>
                                    <ErrorMsg message={errors.website?.message} />
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">
                                    Company Description
                                </label>
                                <div className="relative">
                                    <FileText className="absolute left-5 top-6 text-indigo-500/50" size={18} />
                                    <textarea 
                                        {...register('description')} 
                                        rows={5}
                                        className={`w-full bg-black/60 border border-white/10 rounded-[32px] p-6 pl-14 text-sm text-white font-medium outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800 ${errors.description ? 'border-red-500/50' : ''}`} 
                                        placeholder="Briefly describe your organization's mission and security focus..."
                                    />
                                </div>
                                <ErrorMsg message={errors.description?.message} />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">
                                        Industry Vertical
                                    </label>
                                    <div className="relative">
                                        <Briefcase className="absolute left-5 top-1/2 -translate-y-1/2 text-indigo-500/50" size={18} />
                                        <input 
                                            {...register('industry')} 
                                            className="w-full bg-black/60 border border-white/10 rounded-3xl p-5 pl-14 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" 
                                            placeholder="FINTECH / CRYPTO"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">
                                        Primary Jurisdiction (Country)
                                    </label>
                                    <div className="relative">
                                        <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 text-indigo-500/50" size={18} />
                                        <input 
                                            {...register('country')} 
                                            className="w-full bg-black/60 border border-white/10 rounded-3xl p-5 pl-14 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" 
                                            placeholder="USA / GLOBAL"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 flex justify-end">
                                <button 
                                    type="submit" 
                                    disabled={mutation.isPending || !isDirty}
                                    className={`px-12 py-5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-3xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4`}
                                >
                                    {mutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <><ShieldCheck size={18} /> Sync Profile Node</>}
                                </button>
                            </div>
                        </form>
                    </PremiumCard>
                </div>

                <div className="space-y-10">
                    <PremiumCard title="Verification Status" icon={ShieldCheck}>
                        <div className="space-y-6">
                            <div className={`p-6 rounded-3xl border ${org?.verified_status === 'VERIFIED' ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-amber-500/5 border-amber-500/20'}`}>
                                <div className="flex items-center gap-4 mb-4">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${org?.verified_status === 'VERIFIED' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                        <ShieldCheck size={20} />
                                    </div>
                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-widest opacity-50">Current Tier</div>
                                        <div className={`text-sm font-semibold uppercase tracking-tight ${org?.verified_status === 'VERIFIED' ? 'text-emerald-400' : 'text-amber-400'}`}>
                                            {org?.verified_status || 'PENDING'}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500 font-medium leading-relaxed italic">
                                    {org?.verified_status === 'VERIFIED' 
                                        ? "Your organization has completed the full verification protocol and is cleared for high-stakes programs."
                                        : "Your organization is currently in restricted mode. Complete onboarding to unlock high-stakes programs."
                                    }
                                </p>
                            </div>

                            <div className="p-6 bg-indigo-500/5 border border-indigo-500/10 rounded-3xl">
                                <div className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-2 italic">Reputation Signature</div>
                                <div className="text-3xl font-semibold text-white tracking-tighter">{Number(org?.reputation_score || 0).toFixed(2)}</div>
                                <div className="mt-4 h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                    <div 
                                        className="h-full bg-gradient-to-r from-indigo-600 to-purple-600" 
                                        style={{ width: `${Math.min(100, Number(org?.reputation_score || 0) * 20)}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                    </PremiumCard>

                    <div className="p-8 bg-white/[0.02] border border-white/5 rounded-[40px] space-y-8">
                        <div>
                            <div className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-6 italic">Corporate Footprint</div>
                            <div className="grid grid-cols-1 gap-4">
                                <div className="p-5 bg-black/40 rounded-3xl border border-white/5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400"><Shield size={14} /></div>
                                        <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Security Programs</span>
                                    </div>
                                    <span className="text-sm font-semibold text-white italic">{stats?.active_programs || 0}</span>
                                </div>
                                <div className="p-5 bg-black/40 rounded-3xl border border-white/5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400"><FileText size={14} /></div>
                                        <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Open Reports</span>
                                    </div>
                                    <span className="text-sm font-semibold text-white italic">{stats?.open_reports || 0}+</span>
                                </div>
                                <div className="p-5 bg-black/40 rounded-3xl border border-white/5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400"><DollarSign size={14} /></div>
                                        <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Total Bounties</span>
                                    </div>
                                    <span className="text-sm font-semibold text-white italic">${(stats?.total_payouts || 0).toLocaleString()}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </StaggerChildren>
        </div>
    );
}
