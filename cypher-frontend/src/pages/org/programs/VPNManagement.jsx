import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Activity, FileKey, Lock, Plus, RefreshCw, ShieldCheck, Trash2, Upload } from 'lucide-react';

import { hybridVpnApi, programsApi } from '../../../api';
import { EmptyState, LoadingSpinner, PageHeader } from '../../../components/common';
import { PremiumCard } from '../../../components/PremiumUI';

const inputClass = 'w-full bg-black/50 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-indigo-500/60';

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

    const tabs = useMemo(() => {
        const values = [];
        if (program?.vpn_mode === 'ORG_MANAGED') values.push(['credentials', 'Credentials']);
        if (program?.vpn_mode === 'CYPHER_MANAGED') values.push(['provisioning', 'Provisioning']);
        values.push(['sessions', 'Sessions']);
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
        onError: err => toast.error(err.response?.data?.detail || 'Upload failed'),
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
            <div className="flex flex-wrap gap-2">
                {tabs.map(([id, label]) => (
                    <button key={id} onClick={() => setTab(id)} className={`px-5 py-3 rounded-2xl text-xs font-semibold uppercase tracking-widest border ${tab === id ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-white/[0.03] text-gray-400 border-white/10'}`}>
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
                            <div className="space-y-3">
                                {credentials.map(c => (
                                    <div key={c.credential_id} className="p-4 bg-black/30 border border-white/10 rounded-2xl flex items-center justify-between gap-4">
                                        <div>
                                            <p className="text-sm font-semibold text-white">{c.title}</p>
                                            <p className="text-xs text-gray-500">{c.vpn_type} · downloads {c.download_count} · {c.revoked_at ? 'revoked' : 'active'}</p>
                                        </div>
                                        {!c.revoked_at && <button className="btn-secondary text-red-300" onClick={() => revokeMutation.mutate(c.credential_id)}><Trash2 className="h-4 w-4" /></button>}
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
                        <div className="space-y-3">
                            {sessions.map(s => (
                                <div key={s.session_id} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 bg-black/30 border border-white/10 rounded-2xl text-sm">
                                    <span className="text-white">{s.vpn_username || 'researcher'}</span>
                                    <span className="text-gray-400">{s.source_ip || 'unknown'} → {s.assigned_vpn_ip || '-'}</span>
                                    <span className="text-gray-400">{s.connected_at ? new Date(s.connected_at).toLocaleString() : '-'}</span>
                                    <span className={s.disconnected_at ? 'text-gray-500' : 'text-emerald-400'}>{s.disconnected_at ? 'Ended' : 'Active'}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </PremiumCard>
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
