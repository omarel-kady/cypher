import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { orgsApi } from '../../api';
import { PageHeader, LoadingSpinner, ErrorMsg } from '../../components/common';
import { Building2, Globe, FileText, MapPin, Briefcase, ShieldCheck, Loader2, Shield, DollarSign, TrendingUp } from 'lucide-react';
import CountryDropdown from '../../components/CountryDropdown';
import { toast } from 'react-toastify';
import { ScrollReveal } from '../../components/animation';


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

    const { register, handleSubmit, watch, setValue, formState: { errors, isDirty }, reset } = useForm({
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
            <div className="reveal-up">
                <PageHeader 
                    title="Organization Profile" 
                    subtitle="Manage your organization's public identity and metadata."
                    variant="premium"
                                    />
            </div>

            <div className="reveal-up">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-10">
                <div className="lg:col-span-2 space-y-10">
                    <div className="bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
                        <div className="flex items-center gap-3 px-7 py-5 border-b border-white/5">
                            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                <Building2 size={15} className="text-indigo-400" />
                            </div>
                            <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Basic Information</span>
                        </div>
                        <form onSubmit={handleSubmit(onSubmit)} className="p-7 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">
                                        Organization Name
                                    </label>
                                    <div className="relative">
                                        <Building2 className="absolute left-5 top-1/2 -translate-y-1/2 text-indigo-500/50" size={18} />
                                        <input 
                                            {...register('name')} 
                                            className={`w-full bg-black/60 border border-white/10 rounded-3xl p-5 pl-14 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-white/20 ${errors.name ? 'border-red-500/50' : ''}`} 
                                            placeholder="CYPHER LABS"
                                        />
                                    </div>
                                    <ErrorMsg message={errors.name?.message} />
                                </div>

                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">
                                        Website
                                    </label>
                                    <div className="relative">
                                        <Globe className="absolute left-5 top-1/2 -translate-y-1/2 text-indigo-500/50" size={18} />
                                        <input 
                                            {...register('website')} 
                                            className={`w-full bg-black/60 border border-white/10 rounded-3xl p-5 pl-14 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-white/20 ${errors.website ? 'border-red-500/50' : ''}`} 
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
                                        className={`w-full bg-black/60 border border-white/10 rounded-[32px] p-6 pl-14 text-sm text-white font-medium outline-none focus:border-indigo-500/50 transition-all placeholder-white/20 ${errors.description ? 'border-red-500/50' : ''}`} 
                                        placeholder="Briefly describe your organization's mission and security focus..."
                                    />
                                </div>
                                <ErrorMsg message={errors.description?.message} />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">
                                        Industry
                                    </label>
                                    <div className="relative">
                                        <Briefcase className="absolute left-5 top-1/2 -translate-y-1/2 text-indigo-500/50" size={18} />
                                        <input 
                                            {...register('industry')} 
                                            className="w-full bg-black/60 border border-white/10 rounded-3xl p-5 pl-14 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-white/20" 
                                            placeholder="FINTECH / CRYPTO"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">
                                        Country
                                    </label>
                                    <CountryDropdown
                                        value={watch('country')}
                                        onChange={v => setValue('country', v)}
                                    />
                                </div>
                            </div>

                            <div className="pt-6 flex justify-end">
                                <button 
                                    type="submit" 
                                    disabled={mutation.isPending || !isDirty}
                                    className={`px-12 py-5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-3xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4`}
                                >
                                    {mutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <><ShieldCheck size={18} /> Save Profile</>}
                                </button>
                            </div>
                        </form>
                    </div>{/* end Basic Information card */}
                </div>

                {/* ── Right column ── */}
                <div className="space-y-6">

                    {/* Verification Status */}
                    <div className="bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
                        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5">
                            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                <ShieldCheck size={15} className="text-indigo-400" />
                            </div>
                            <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Verification Status</span>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className={`p-5 rounded-2xl border ${org?.verified_status === 'VERIFIED' ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-amber-500/5 border-amber-500/20'}`}>
                                <div className="flex items-center gap-3 mb-3">
                                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${org?.verified_status === 'VERIFIED' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                                        <ShieldCheck size={16} />
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-black uppercase tracking-[0.15em] text-white/40 mb-0.5">Current Tier</div>
                                        <div className={`text-xs font-black uppercase tracking-widest ${org?.verified_status === 'VERIFIED' ? 'text-emerald-400' : 'text-amber-400'}`}>
                                            {org?.verified_status || 'PENDING'}
                                        </div>
                                    </div>
                                </div>
                                <p className="text-xs font-medium text-white/60 leading-relaxed">
                                    {org?.verified_status === 'VERIFIED'
                                        ? "Your organization has completed the full verification protocol and is cleared for high-stakes programs."
                                        : "Complete onboarding to unlock high-stakes programs."}
                                </p>
                            </div>

                            <div className="p-5 bg-indigo-500/5 border border-indigo-500/15 rounded-2xl">
                                <div className="text-[10px] font-black uppercase tracking-[0.15em] text-indigo-400 mb-2">Reputation Score</div>
                                <div className="text-3xl font-black text-white tracking-tighter mb-3">{Number(org?.reputation_score || 0).toFixed(2)}</div>
                                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                    <div className="h-full bg-gradient-to-r from-indigo-600 to-purple-500 transition-all duration-700"
                                        style={{ width: `${Math.min(100, Number(org?.reputation_score || 0) * 20)}%` }} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Activity Overview */}
                    <div className="bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
                        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5">
                            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                <TrendingUp size={15} className="text-indigo-400" />
                            </div>
                            <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Activity Overview</span>
                        </div>
                        <div className="divide-y divide-white/5">
                            {[
                                { icon: Shield,    color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',  label: 'Security Programs', value: stats?.active_programs || 0       },
                                { icon: FileText,  color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', label: 'Open Reports',       value: `${stats?.open_reports || 0}+`  },
                                { icon: DollarSign,color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',      label: 'Total Bounties',      value: `$${(stats?.total_payouts || 0).toLocaleString()}` },
                            ].map(({ icon: Icon, color, label, value }) => (
                                <div key={label} className="flex items-center justify-between px-6 py-4 hover:bg-white/[0.02] transition-all">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${color}`}>
                                            <Icon size={13} />
                                        </div>
                                        <span className="text-xs font-bold uppercase tracking-[0.1em] text-white/70">{label}</span>
                                    </div>
                                    <span className="text-sm font-black text-white">{value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            </div>
        </div>
    );
}
