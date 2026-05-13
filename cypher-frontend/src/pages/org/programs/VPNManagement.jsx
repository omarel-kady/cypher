import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Activity, FileKey, Lock, Plus, RefreshCw, ShieldCheck, Trash2, Upload } from 'lucide-react';

import { hybridVpnApi, programsApi, testingApi } from '../../../api';
import { EmptyState, LoadingSpinner, PageHeader } from '../../../components/common';
import { PremiumCard } from '../../../components/PremiumUI';

const inputClass = "w-full bg-[#0a0a0c] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 outline-none transition-all placeholder-gray-600 appearance-none";

export default function VPNManagement() {
    const { id: programId } = useParams();
    const qc = useQueryClient();
    const [tab, setTab] = useState('credentials');
    const [form, setForm] = useState({ vpn_type: 'OPENVPN', title: '', payload: '', file: null, one_time_view: false });

    const { data: program, isLoading: programLoading } = useQuery({
        queryKey: ['program', programId],
        queryFn: () => programsApi.get(programId).then(r => r.data),
    });
    const { data: credentials = [], isLoading: credentialLoading } = useQuery({
        queryKey: ['vpn-credentials', programId],
        queryFn: () => hybridVpnApi.listCredentials(programId).then(r => r.data),
        enabled: program?.vpn_mode === 'ORG_MANAGED',
    });
    const { data: provisioning } = useQuery({
        queryKey: ['vpn-provisioning', programId],
        queryFn: () => hybridVpnApi.getProvisioning(programId).then(r => r.data),
        enabled: program?.vpn_mode === 'CYPHER_MANAGED',
    });
    const { data: sessions = [] } = useQuery({
        queryKey: ['vpn-org-sessions', programId],
        queryFn: () => hybridVpnApi.getOrgSessions(programId).then(r => r.data),
        enabled: !!program && program.vpn_mode !== 'NONE',
    });
    const { data: activity } = useQuery({
        queryKey: ['vpn-activity-summary', programId],
        queryFn: () => testingApi.getProgramActivity(programId).then(r => r.data),
        enabled: !!program && program.vpn_mode !== 'NONE',
    });

    const tabs = useMemo(() => {
        const values = [];
        if (program?.vpn_mode === 'ORG_MANAGED') values.push(['credentials', 'Credentials']);
        if (program?.vpn_mode === 'CYPHER_MANAGED') values.push(['provisioning', 'Provisioning']);
        values.push(['sessions', 'Sessions']);
        values.push(['monitoring', 'Monitoring']);
        return values;
    }, [program?.vpn_mode]);

    const uploadMutation = useMutation({
        mutationFn: async () => {
            let file_bytes_b64 = null;
            let file_name = null;
            if (form.file) {
                file_name = form.file.name;
                file_bytes_b64 = await fileToBase64(form.file);
            }
            return hybridVpnApi.uploadCredential({
                program_id: programId,
                vpn_type: form.vpn_type,
                title: form.title,
                payload_json: form.payload ? { instructions: form.payload } : {},
                file_bytes_b64,
                file_name,
                one_time_view: form.one_time_view,
            });
        },
        onSuccess: () => {
            toast.success('Credential uploaded');
            setForm({ vpn_type: 'OPENVPN', title: '', payload: '', file: null, one_time_view: false });
            qc.invalidateQueries({ queryKey: ['vpn-credentials', programId] });
        },
        onError: err => {
            const detail = err.response?.data?.detail;
            let message = 'Upload failed';
            
            if (typeof detail === 'string') {
                message = detail;
            } else if (Array.isArray(detail)) {
                message = detail.map(d => d.msg || d.userMessage).join(', ');
            } else if (typeof detail === 'object' && detail !== null) {
                message = detail.userMessage || detail.message || JSON.stringify(detail);
            }
            
            toast.error(message);
        },
    });

    const revokeMutation = useMutation({
        mutationFn: id => hybridVpnApi.revokeCredential(id),
        onSuccess: () => {
            toast.success('Credential revoked');
            qc.invalidateQueries({ queryKey: ['vpn-credentials', programId] });
        },
    });

    const provisionMutation = useMutation({
        mutationFn: () => hybridVpnApi.requestProvisioning({ program_id: programId, access_scope: program?.vpn_notes }),
        onSuccess: () => {
            toast.success('Provisioning requested');
            qc.invalidateQueries({ queryKey: ['vpn-provisioning', programId] });
        },
    });

    if (programLoading) return <div className="py-20 flex justify-center"><LoadingSpinner size="lg" /></div>;
    if (!program || program.vpn_mode === 'NONE') return <EmptyState icon={ShieldCheck} title="No VPN configured" description="This program does not require VPN access." />;

    return (
        <div className="max-w-6xl mx-auto pb-16 space-y-8">
            <PageHeader title="VPN Access Management" subtitle="Secure credential vault, provisioning, and session monitoring" />
            <div className="flex bg-[#0a0a0c] border border-white/10 p-1.5 rounded-2xl w-max overflow-x-auto custom-scrollbar">
                {tabs.map(([id, label]) => (
                    <button 
                        key={id} 
                        onClick={() => setTab(id)} 
                        className={`px-6 py-2.5 rounded-xl text-sm font-bold tracking-wide transition-all whitespace-nowrap ${
                            tab === id 
                            ? 'bg-indigo-500/20 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)] border border-indigo-500/30' 
                            : 'text-gray-500 hover:text-white border border-transparent'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {tab === 'credentials' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <PremiumCard title="Upload Credential" icon={Upload} className="lg:col-span-1">
                        <div className="space-y-3">
                            <select className={inputClass} value={form.vpn_type} onChange={e => setForm(f => ({ ...f, vpn_type: e.target.value }))}>
                                {['OPENVPN', 'WIREGUARD', 'USERNAME_PASSWORD', 'SSH_BASTION', 'PRIVATE_KEY', 'MANUAL_INSTRUCTIONS'].map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                            <input className={inputClass} placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                            <input className={inputClass} type="file" accept=".ovpn,.conf,.txt" onChange={e => setForm(f => ({ ...f, file: e.target.files?.[0] || null }))} />
                            <textarea className={inputClass} rows={5} placeholder="Instructions or credential notes" value={form.payload} onChange={e => setForm(f => ({ ...f, payload: e.target.value }))} />
                            <label className="flex items-center gap-2 text-sm text-gray-300"><input type="checkbox" checked={form.one_time_view} onChange={e => setForm(f => ({ ...f, one_time_view: e.target.checked }))} /> Destroy after first reveal</label>
                            <button className="btn-primary w-full justify-center" disabled={!form.title || uploadMutation.isPending} onClick={() => uploadMutation.mutate()}>
                                <Plus className="h-4 w-4 mr-2" /> Upload
                            </button>
                        </div>
                    </PremiumCard>
                    <PremiumCard title="Credential Vault" icon={FileKey} className="lg:col-span-2">
                        {credentialLoading ? <LoadingSpinner /> : credentials.length === 0 ? <EmptyState icon={Lock} title="No credentials" description="Upload a VPN credential to make it available to eligible researchers." /> : (
                            <div className="space-y-4">
                                {credentials.map(c => (
                                    <div key={c.credential_id} className="relative overflow-hidden p-5 bg-[#0a0a0c] border border-white/5 rounded-2xl group hover:border-indigo-500/30 transition-all duration-300 hover:shadow-[0_0_30px_-10px_rgba(99,102,241,0.15)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[50px] rounded-full group-hover:bg-indigo-500/10 transition-all duration-700 pointer-events-none" />
                                        <div className="flex items-center gap-4 relative z-10 min-w-0">
                                            <div className="h-12 w-12 rounded-xl bg-white/[0.03] flex items-center justify-center border border-white/10 group-hover:border-indigo-500/30 group-hover:bg-indigo-500/10 transition-colors shrink-0">
                                                <FileKey className="h-5 w-5 text-gray-500 group-hover:text-indigo-400 transition-colors" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-bold text-white text-base group-hover:text-indigo-100 transition-colors truncate">{c.title}</p>
                                                <div className="flex items-center flex-wrap gap-2 mt-1.5">
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded-md">{c.vpn_type}</span>
                                                    <span className="text-[10px] uppercase text-gray-600 font-bold">•</span>
                                                    <span className="text-[10px] font-semibold text-gray-500">{c.download_count} downloads</span>
                                                    <span className="text-[10px] uppercase text-gray-600 font-bold">•</span>
                                                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${c.revoked_at ? 'text-red-400 bg-red-500/10 border border-red-500/20' : 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'}`}>
                                                        {c.revoked_at ? 'Revoked' : 'Active'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="relative z-10 shrink-0 w-full sm:w-auto flex justify-end">
                                            {!c.revoked_at && (
                                                <button 
                                                    className="h-10 w-10 flex items-center justify-center rounded-xl bg-red-500/5 text-red-400 border border-red-500/10 hover:bg-red-500 hover:text-white hover:border-red-500 hover:shadow-[0_0_15px_rgba(239,68,68,0.4)] transition-all" 
                                                    onClick={() => revokeMutation.mutate(c.credential_id)}
                                                    title="Revoke Credential"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </PremiumCard>
                </div>
            )}

            {tab === 'provisioning' && (
                <PremiumCard title="Provisioning Status" icon={RefreshCw}>
                    {provisioning ? (
                        <div className="space-y-2">
                            <p className="text-2xl font-semibold text-white">{provisioning.provisioning_status}</p>
                            <p className="text-sm text-gray-400">Monthly cost: ${provisioning.monthly_cost}</p>
                            <p className="text-sm text-gray-500">Requested: {provisioning.created_at ? new Date(provisioning.created_at).toLocaleString() : 'Unknown'}</p>
                        </div>
                    ) : (
                        <button className="btn-primary" onClick={() => provisionMutation.mutate()} disabled={provisionMutation.isPending}>Request Cypher VPN Provisioning</button>
                    )}
                </PremiumCard>
            )}

            {tab === 'sessions' && (
                <PremiumCard title="Sessions" icon={Activity}>
                    {sessions.length === 0 ? <EmptyState icon={Activity} title="No sessions" description="VPN activity will appear here." /> : (
                        <div className="space-y-4">
                            {sessions.map(s => (
                                <div key={s.session_id} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-5 bg-[#0a0a0c] border border-white/5 hover:border-indigo-500/30 rounded-2xl text-sm transition-all relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[50px] rounded-full group-hover:bg-indigo-500/10 transition-all duration-700 pointer-events-none" />
                                    
                                    <div className="relative z-10">
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">User</p>
                                        <span className="text-white font-semibold flex items-center gap-2">
                                            <div className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                                            {s.vpn_username || 'researcher'}
                                        </span>
                                    </div>
                                    <div className="relative z-10">
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">Routing</p>
                                        <span className="text-gray-300 font-mono text-[11px] bg-white/5 px-2.5 py-1 rounded-lg border border-white/10 flex items-center gap-2 w-max">
                                            {s.source_ip || 'unknown'} 
                                            <span className="text-indigo-400">→</span> 
                                            {s.assigned_vpn_ip || '-'}
                                        </span>
                                    </div>
                                    <div className="relative z-10">
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1">Connected</p>
                                        <span className="text-gray-300">{s.connected_at ? new Date(s.connected_at).toLocaleString() : '-'}</span>
                                    </div>
                                    <div className="relative z-10 flex flex-col justify-center">
                                        <span className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider w-max border ${s.disconnected_at ? 'text-gray-500 bg-gray-900/50 border-gray-800' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.15)]'}`}>
                                            {s.disconnected_at ? 'Ended' : 'Active Session'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </PremiumCard>
            )}

            {tab === 'monitoring' && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <PremiumCard title="Total Effort" icon={Activity}>
                            <div className="text-4xl font-bold text-white">{activity?.total_hours_last_14_days || 0}<span className="text-sm text-gray-500 ml-1">hrs</span></div>
                            <p className="text-xs text-gray-500 mt-1">Logged in last 14 days</p>
                        </PremiumCard>
                    </div>

                    <PremiumCard title="Researcher Activity Heatmap" icon={Activity}>
                        <p className="text-xs text-gray-500 mb-6">Anonymized daily active hours (Last 14 Days)</p>
                        {!activity?.days?.length ? (
                            <EmptyState icon={Activity} title="No activity recorded" description="Researcher work hours will be plotted here." />
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-end gap-1 h-32">
                                    {activity.days.map((d, i) => (
                                        <div key={i} className="flex-1 group relative">
                                            <div
                                                className="w-full bg-indigo-500/40 rounded-t-md hover:bg-indigo-400 transition-all border-t border-x border-indigo-500/20"
                                                style={{ height: `${Math.max((d.total_active_hours / Math.max(...activity.days.map(x => x.total_active_hours), 1)) * 100, 5)}%` }}
                                            />
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black border border-white/10 rounded text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                                {d.date}: {d.total_active_hours}h ({d.session_count} sessions)
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex justify-between text-[10px] text-gray-600 font-mono uppercase">
                                    <span>{activity.days[0].date}</span>
                                    <span>Today</span>
                                </div>
                            </div>
                        )}
                    </PremiumCard>
                </div>
            )}
        </div>
    );
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}
