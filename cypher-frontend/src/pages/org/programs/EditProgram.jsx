import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { programsApi } from '../../../api';
import { PageHeader, LoadingSpinner, StatusBadge } from '../../../components/common';
import { Pencil, Check, X, Plus, Loader2, Info } from 'lucide-react';
import { toast } from 'react-toastify';

// ── Inline editable field wrapper ─────────────────────────────────────────────
function Section({ title, onSave, saving, children, viewContent }) {
    const [editing, setEditing] = useState(false);

    const handleSave = async () => {
        const ok = await onSave();
        if (ok !== false) setEditing(false);
    };

    return (
        <div className="bg-[#0f1113] border border-white/5 rounded-[32px] sm:rounded-[40px] overflow-hidden group/section">
            <div className="p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-white/5 bg-white/[0.01]">
                <div className="flex items-center gap-4">
                    <div className="h-2 w-2 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                    <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-tighter italic">{title}</h3>
                </div>
                {!editing ? (
                    <button
                        onClick={() => setEditing(true)}
                        className="flex items-center justify-center gap-3 text-[10px] font-black text-gray-500 uppercase tracking-widest hover:text-white transition-all border border-white/5 hover:border-white/20 rounded-xl px-6 py-3 bg-white/[0.02] w-full sm:w-auto"
                    >
                        <Pencil size={14} /> CALIBRATE
                    </button>
                ) : (
                    <div className="flex gap-3 w-full sm:w-auto">
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-3 text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase tracking-widest rounded-xl px-6 py-3 transition-all disabled:opacity-50"
                        >
                            {saving ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
                            COMMIT
                        </button>
                        <button
                            onClick={() => setEditing(false)}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-3 text-[10px] text-gray-400 font-black uppercase tracking-widest border border-white/5 hover:bg-white/5 rounded-xl px-6 py-3 transition-all"
                        >
                            <X size={14} /> ABORT
                        </button>
                    </div>
                )}
            </div>
            <div className="p-6 sm:p-10">
                {editing ? children : viewContent}
            </div>
        </div>
    );
}

function ViewRow({ label, value }) {
    if (!value && value !== false && value !== 0) return null;
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between py-4 border-b border-white/[0.03] last:border-0 gap-1 sm:gap-6">
            <span className="text-[10px] font-black text-indigo-400/40 uppercase tracking-widest">{label}</span>
            <span className="text-sm font-black text-gray-300 uppercase tracking-tight truncate max-w-full sm:max-w-xs">{String(value)}</span>
        </div>
    );
}

export default function EditProgram() {
    const { id: programId } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState('');
    const [programStatus, setProgramStatus] = useState('DRAFT');
    const [transitioning, setTransitioning] = useState(false);
    const [scopes, setScopes] = useState([]);
    const [showScopeForm, setShowScopeForm] = useState(false);
    const [newScope, setNewScope] = useState({ asset_identifier: '', instruction_notes: '', is_in_scope: true });
    const [addingScope, setAddingScope] = useState(false);

    // Section states
    const [basics, setBasics] = useState({ title: '', description: '', visibility: 'PUBLIC' });
    const [bounty, setBounty] = useState({ low_min: '', low_max: '', medium_min: '', medium_max: '', high_min: '', high_max: '', critical_min: '', critical_max: '' });
    const [settings, setSettings] = useState({ start_date: '', end_date: '', disclosure_policy: '', testing_limitation: '', allow_duplicates: false, allow_public_disclosure: false });

    const merge = (setter) => (patch) => setter(p => ({ ...p, ...patch }));

    useEffect(() => {
        const load = async () => {
            try {
                const [progRes, scopeRes] = await Promise.all([
                    programsApi.get(programId),
                    programsApi.getScope(programId).catch(() => ({ data: [] })),
                ]);
                const p = progRes.data;
                setProgramStatus(p.status);
                setBasics({ title: p.title || '', description: p.description || '', visibility: p.visibility || 'PUBLIC' });
                if (p.reward_config) {
                    const rc = p.reward_config;
                    setBounty({
                        low_min: rc.low?.[0] ?? '', low_max: rc.low?.[1] ?? '',
                        medium_min: rc.medium?.[0] ?? '', medium_max: rc.medium?.[1] ?? '',
                        high_min: rc.high?.[0] ?? '', high_max: rc.high?.[1] ?? '',
                        critical_min: rc.critical?.[0] ?? '', critical_max: rc.critical?.[1] ?? '',
                    });
                }
                setSettings({
                    start_date: p.start_date || '',
                    end_date: p.end_date || '',
                    disclosure_policy: p.setting?.disclosure_policy || '',
                    testing_limitation: p.setting?.testing_limitation || '',
                    allow_duplicates: p.setting?.allow_duplicates || false,
                    allow_public_disclosure: p.setting?.allow_public_disclosure || false,
                });
                setScopes(scopeRes.data || []);
            } catch {
                toast.error('Failed to load program');
                navigate('/org/programs');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [programId]);

    // ── Save handlers ──────────────────────────────────────────────────────────
    const saveBasics = async () => {
        setSaving('basics');
        try {
            await programsApi.update(programId, { title: basics.title, description: basics.description, visibility: basics.visibility });
            toast.success('Details saved');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save');
            return false;
        } finally { setSaving(''); }
    };

    const saveBounty = async () => {
        setSaving('bounty');
        try {
            await programsApi.update(programId, {
                reward_config: {
                    low_bounty_min: Number(bounty.low_min), low_bounty_max: Number(bounty.low_max),
                    medium_bounty_min: Number(bounty.medium_min), medium_bounty_max: Number(bounty.medium_max),
                    high_bounty_min: Number(bounty.high_min), high_bounty_max: Number(bounty.high_max),
                    critical_bounty_min: Number(bounty.critical_min), critical_bounty_max: Number(bounty.critical_max),
                }
            });
            toast.success('Bounty saved');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save bounty');
            return false;
        } finally { setSaving(''); }
    };

    const saveSettings = async () => {
        setSaving('settings');
        try {
            await programsApi.update(programId, {
                start_date: settings.start_date || undefined,
                end_date: settings.end_date || undefined,
                setting: {
                    disclosure_policy: settings.disclosure_policy,
                    testing_limitation: settings.testing_limitation,
                    allow_duplicates: settings.allow_duplicates,
                    allow_public_disclosure: settings.allow_public_disclosure,
                }
            });
            toast.success('Settings saved');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save settings');
            return false;
        } finally { setSaving(''); }
    };

    const addScope = async () => {
        if (!newScope.asset_identifier.trim()) return;
        setAddingScope(true);
        try {
            const res = await programsApi.addScope(programId, newScope);
            setScopes(s => [...s, { ...newScope, scope_id: res.data.scope_id }]);
            setNewScope({ asset_identifier: '', instruction_notes: '', is_in_scope: true });
            setShowScopeForm(false);
            toast.success('Target added');
        } catch {
            toast.error('Failed to add target');
        } finally { setAddingScope(false); }
    };

    // ── Status transition ──────────────────────────────────────────────────────
    const transitions = {
        DRAFT: { next: 'PUBLISHED', label: 'Publish Program', color: 'bg-emerald-600 hover:bg-emerald-700' },
        PUBLISHED: { next: 'CLOSED', label: 'Close Program', color: 'bg-amber-600 hover:bg-amber-700' },
        CLOSED: { next: 'ARCHIVED', label: 'Archive Program', color: 'bg-gray-600 hover:bg-gray-700' },
    };
    const transition = transitions[programStatus];

    const handleTransition = async () => {
        setTransitioning(true);
        try {
            await programsApi.transitionStatus(programId, transition.next);
            toast.success(`Program ${transition.next.toLowerCase()}`);
            setProgramStatus(transition.next);
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed');
        } finally { setTransitioning(false); }
    };

    if (loading) return <div className="flex justify-center items-center py-32"><LoadingSpinner size="lg" /></div>;

    const isDraft = programStatus === 'DRAFT';

    return (
        <div className="max-w-3xl mx-auto space-y-5">
            <PageHeader
                title={basics.title || 'Edit Program'}
                subtitle="Click Edit on any section to make changes"
            />

            {/* ── Program Status ─────────────────────────────────────────── */}
            <div className="bg-[#0f1113] border border-white/5 rounded-[32px] p-6 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden relative group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/[0.02] blur-[40px] pointer-events-none group-hover:bg-indigo-500/5 transition-all" />
                <div className="flex items-center gap-6 w-full sm:w-auto">
                    <div className="flex flex-col gap-1">
                        <span className="text-[9px] font-black text-indigo-400/40 uppercase tracking-[0.2em] italic">Protocol_State</span>
                        <StatusBadge status={programStatus} />
                    </div>
                </div>
                {transition ? (
                    <button
                        onClick={handleTransition}
                        disabled={transitioning}
                        className={`w-full sm:w-auto flex items-center justify-center gap-4 px-10 py-5 rounded-2xl text-white text-[10px] font-black uppercase tracking-widest shadow-2xl transition-all disabled:opacity-50 ${transition.color.replace('hover:bg-', 'shadow-')}/20 ${transition.color}`}
                    >
                        {transitioning ? <Loader2 className="animate-spin" size={16} /> : transition.label.toUpperCase().replace(' ', '_')}
                    </button>
                ) : (
                    <div className="flex items-center gap-3 text-[9px] font-black text-gray-700 uppercase tracking-widest italic bg-white/[0.02] px-6 py-4 rounded-xl border border-white/5 w-full sm:w-auto justify-center">
                        <Info size={14} className="opacity-40" /> TERMINAL_STATE_REACHED
                    </div>
                )}
            </div>

            {/* ── Basics ────────────────────────────────────────────────── */}
            <Section
                title="Program Details"
                saving={saving === 'basics'}
                onSave={saveBasics}
                viewContent={
                    <div className="space-y-1">
                        <ViewRow label="Title" value={basics.title} />
                        <ViewRow label="Visibility" value={basics.visibility} />
                        {basics.description && (
                            <div className="pt-2">
                                <p className="text-xs text-gray-500 mb-1">Description</p>
                                <p className="text-sm text-gray-300 whitespace-pre-wrap line-clamp-4">{basics.description}</p>
                            </div>
                        )}
                    </div>
                }
            >
                <div className="space-y-8 relative z-10">
                    <div className="space-y-3">
                        <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Tactical Designation</label>
                        <input 
                            className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800" 
                            value={basics.title} 
                            onChange={e => merge(setBasics)({ title: e.target.value })} 
                        />
                    </div>
                    <div className="space-y-3">
                        <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Intelligence Parameters</label>
                        <textarea 
                            rows={6} 
                            className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 text-sm text-gray-400 font-mono outline-none focus:border-indigo-500/50 transition-all leading-relaxed placeholder:text-gray-800" 
                            value={basics.description} 
                            onChange={e => merge(setBasics)({ description: e.target.value })} 
                        />
                    </div>
                    <div className="space-y-3">
                        <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Network Visibility</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {['PUBLIC', 'PRIVATE'].map(v => (
                                <button 
                                    key={v} 
                                    type="button" 
                                    onClick={() => merge(setBasics)({ visibility: v })}
                                    className={`rounded-2xl border-2 p-5 flex flex-col items-center gap-2 transition-all duration-300 ${basics.visibility === v ? 'border-indigo-500/50 bg-indigo-500/10 text-white shadow-xl shadow-indigo-500/10' : 'border-white/5 bg-white/[0.02] text-gray-600 hover:border-white/10'}`}
                                >
                                    <span className="text-[10px] font-black uppercase tracking-widest">{v}</span>
                                    <span className="text-[9px] font-black opacity-40 italic">{v === 'PUBLIC' ? 'Global Node' : 'Stealth Protocol'}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </Section>

            {/* ── Scope ─────────────────────────────────────────────────── */}
            {/* ── Scope ─────────────────────────────────────────────────── */}
            <div className="bg-[#0f1113] border border-white/5 rounded-[32px] sm:rounded-[40px] overflow-hidden group/scope">
                <div className="p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-white/5 bg-white/[0.01]">
                    <div className="flex items-center gap-4">
                        <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                        <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-tighter italic">VULNERABILITY_SCOPE</h3>
                    </div>
                    <button 
                        onClick={() => setShowScopeForm(s => !s)}
                        className="flex items-center justify-center gap-3 text-[10px] font-black text-indigo-400 uppercase tracking-widest hover:text-white transition-all border border-indigo-500/20 hover:border-indigo-500/50 rounded-xl px-6 py-3 bg-indigo-500/5 w-full sm:w-auto"
                    >
                        <Plus size={14} className={`${showScopeForm ? 'rotate-45' : ''} transition-transform`} /> {showScopeForm ? 'ABORT_APPEND' : 'APPEND_TARGET'}
                    </button>
                </div>

                <div className="p-6 sm:p-10 space-y-6">
                    {scopes.length === 0 && !showScopeForm && (
                        <div className="py-10 text-center border-2 border-dashed border-white/5 rounded-3xl">
                            <p className="text-[10px] font-black text-gray-700 uppercase tracking-widest italic">No operational targets defined.</p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-3">
                        {scopes.map((s, i) => (
                            <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white/[0.01] border border-white/5 rounded-2xl group/item hover:bg-white/[0.03] transition-all gap-4">
                                <div className="flex items-center gap-4">
                                    <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border ${s.is_in_scope ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                                        <ShieldCheck size={14} />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs font-black text-white font-mono truncate">{s.asset_identifier}</div>
                                        {s.instruction_notes && <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest mt-1 italic">{s.instruction_notes}</p>}
                                    </div>
                                </div>
                                <div className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-700 sm:text-right italic">VERIFIED_TARGET</div>
                            </div>
                        ))}
                    </div>

                    {showScopeForm && (
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-indigo-500/5 border border-indigo-500/20 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl shadow-indigo-500/10"
                        >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <label className="block text-[9px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Asset ID</label>
                                    <input 
                                        className="w-full bg-black/40 border border-white/5 rounded-xl px-5 py-4 text-xs text-white font-mono outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800" 
                                        placeholder="E.G. *.CORE.NET"
                                        value={newScope.asset_identifier} 
                                        onChange={e => setNewScope(s => ({ ...s, asset_identifier: e.target.value }))} 
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="block text-[9px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Notes</label>
                                    <input 
                                        className="w-full bg-black/40 border border-white/5 rounded-xl px-5 py-4 text-xs text-white font-mono outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800" 
                                        placeholder="OPTIONAL_GUIDELINES"
                                        value={newScope.instruction_notes} 
                                        onChange={e => setNewScope(s => ({ ...s, instruction_notes: e.target.value }))} 
                                    />
                                </div>
                            </div>
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-4 border-t border-white/5">
                                <label className="flex items-center gap-4 cursor-pointer group/check w-full sm:w-auto">
                                    <div className="relative">
                                        <input 
                                            type="checkbox" 
                                            className="sr-only" 
                                            checked={newScope.is_in_scope}
                                            onChange={e => setNewScope(s => ({ ...s, is_in_scope: e.target.checked }))} 
                                        />
                                        <div className={`h-6 w-11 rounded-full transition-all duration-300 ${newScope.is_in_scope ? 'bg-indigo-600' : 'bg-gray-800'}`} />
                                        <div className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white transition-all duration-300 ${newScope.is_in_scope ? 'translate-x-5' : 'translate-x-0'}`} />
                                    </div>
                                    <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest group-hover/check:text-white transition-colors">Confirm Authority</span>
                                </label>
                                <div className="flex gap-3 w-full sm:w-auto">
                                    <button 
                                        onClick={addScope} 
                                        disabled={addingScope} 
                                        className="flex-1 sm:flex-none px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
                                    >
                                        {addingScope ? <Loader2 className="animate-spin" size={14} /> : 'APPEND'}
                                    </button>
                                    <button 
                                        onClick={() => setShowScopeForm(false)} 
                                        className="flex-1 sm:flex-none px-10 py-4 bg-white/5 hover:bg-white/10 text-gray-500 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/5"
                                    >
                                        CANCEL
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* ── Bounty ────────────────────────────────────────────────── */}
            <Section
                title="REWARD_CONFIGURATION"
                saving={saving === 'bounty'}
                onSave={isDraft ? saveBounty : () => {}}
                viewContent={
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                            { key: 'low', label: 'Low', color: 'text-blue-400', bg: 'bg-blue-500/5' },
                            { key: 'medium', label: 'Medium', color: 'text-yellow-400', bg: 'bg-yellow-500/5' },
                            { key: 'high', label: 'High', color: 'text-orange-400', bg: 'bg-orange-500/5' },
                            { key: 'critical', label: 'Critical', color: 'text-red-400', bg: 'bg-red-500/5' },
                        ].map(({ key, label, color, bg }) => (
                            <div key={key} className={`p-5 rounded-2xl border border-white/5 ${bg} flex flex-col gap-2`}>
                                <div className="flex items-center justify-between">
                                    <span className={`text-[10px] font-black uppercase tracking-widest ${color}`}>{label}</span>
                                    <Zap size={10} className={`${color} opacity-40`} />
                                </div>
                                <span className="text-lg font-black text-white">
                                    {bounty[`${key}_min`] && bounty[`${key}_max`]
                                        ? `$${bounty[`${key}_min`]} – $${bounty[`${key}_max`]}`
                                        : <span className="text-gray-700 italic text-sm">NOT_DEFINED</span>}
                                </span>
                            </div>
                        ))}
                    </div>
                }
            >
                {!isDraft && (
                    <div className="flex items-start gap-4 rounded-2xl bg-amber-500/5 border border-amber-500/10 px-6 py-4 mb-8">
                        <Info className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                        <p className="text-[10px] font-black text-amber-500/80 uppercase tracking-widest italic leading-relaxed">Economic recalibration restricted. Program must be in <strong className="text-amber-400">DRAFT_MODE</strong> for payload modifications.</p>
                    </div>
                )}
                <div className="space-y-6">
                    {Object.keys(bounty).filter(k => k.includes('_min')).map(minKey => {
                        const key = minKey.replace('_min', '');
                        const label = key.charAt(0).toUpperCase() + key.slice(1);
                        const colorMap = { low: 'text-blue-400', medium: 'text-yellow-400', high: 'text-orange-400', critical: 'text-red-400' };
                        const color = colorMap[key];
                        
                        return (
                            <div key={key} className="flex flex-col sm:flex-row sm:items-center gap-4 p-6 bg-white/[0.01] border border-white/5 rounded-3xl group/row transition-all hover:bg-white/[0.03]">
                                <span className={`w-24 text-[10px] font-black uppercase tracking-widest ${color}`}>{label}</span>
                                <div className="flex-1 flex items-center gap-4 sm:gap-6">
                                    <div className="relative group/field flex-1">
                                        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-700 text-xs font-black">$</span>
                                        <input 
                                            type="number" 
                                            className={`w-full bg-black/40 border border-white/5 rounded-xl pl-12 pr-6 py-4 text-xs font-black text-white outline-none focus:border-indigo-500/50 transition-all font-mono ${!isDraft ? 'opacity-40 cursor-not-allowed' : ''}`}
                                            placeholder="MIN" 
                                            disabled={!isDraft}
                                            value={bounty[`${key}_min`]} 
                                            onChange={e => merge(setBounty)({ [`${key}_min`]: e.target.value })} 
                                        />
                                    </div>
                                    <div className="h-px w-4 sm:w-6 bg-white/5" />
                                    <div className="relative group/field flex-1">
                                        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-700 text-xs font-black">$</span>
                                        <input 
                                            type="number" 
                                            className={`w-full bg-black/40 border border-white/5 rounded-xl pl-12 pr-6 py-4 text-xs font-black text-white outline-none focus:border-indigo-500/50 transition-all font-mono ${!isDraft ? 'opacity-40 cursor-not-allowed' : ''}`}
                                            placeholder="MAX" 
                                            disabled={!isDraft}
                                            value={bounty[`${key}_max`]} 
                                            onChange={e => merge(setBounty)({ [`${key}_max`]: e.target.value })} 
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </Section>

            {/* ── Settings ──────────────────────────────────────────────── */}
            <Section
                title="CHRONOS_&_POLICY"
                saving={saving === 'settings'}
                onSave={saveSettings}
                viewContent={
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <ViewRow label="ACTIVATION_ISO" value={settings.start_date} />
                            <ViewRow label="EXPIRY_ISO" value={settings.end_date} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <ViewRow label="REDUNDANT_SIGNALS" value={settings.allow_duplicates ? 'ENABLED' : 'BLOCKED'} />
                            <ViewRow label="DISCLOSURE_OVERRIDE" value={settings.allow_public_disclosure ? 'AUTHORIZED' : 'RESTRICTED'} />
                        </div>
                        {settings.disclosure_policy && (
                            <div className="p-6 bg-white/[0.01] border border-white/5 rounded-2xl">
                                <p className="text-[9px] font-black text-indigo-400/40 uppercase tracking-widest mb-3 italic">Operational Policy Intelligence</p>
                                <p className="text-[13px] text-gray-500 font-mono leading-relaxed italic line-clamp-4">{settings.disclosure_policy}</p>
                            </div>
                        )}
                        {settings.testing_limitation && (
                            <div className="p-6 bg-white/[0.01] border border-white/5 rounded-2xl">
                                <p className="text-[9px] font-black text-red-400/40 uppercase tracking-widest mb-3 italic">Tactical Constraints</p>
                                <p className="text-[13px] text-gray-500 font-mono leading-relaxed italic line-clamp-4">{settings.testing_limitation}</p>
                            </div>
                        )}
                    </div>
                }
            >
                <div className="space-y-8 relative z-10">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Activation_Date</label>
                            <input type="date" className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all font-mono" value={settings.start_date} onChange={e => merge(setSettings)({ start_date: e.target.value })} />
                        </div>
                        <div className="space-y-3">
                            <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Expiry_Date</label>
                            <input type="date" className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all font-mono" value={settings.end_date} onChange={e => merge(setSettings)({ end_date: e.target.value })} />
                        </div>
                    </div>
                    <div className="space-y-3">
                        <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Engagement Intelligence</label>
                        <textarea rows={5} className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 text-sm text-gray-400 font-mono outline-none focus:border-indigo-500/50 transition-all leading-relaxed placeholder:text-gray-800" value={settings.disclosure_policy} onChange={e => merge(setSettings)({ disclosure_policy: e.target.value })} />
                    </div>
                    <div className="space-y-3">
                        <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Tactical Limitations</label>
                        <textarea rows={4} className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 text-sm text-gray-400 font-mono outline-none focus:border-indigo-500/50 transition-all leading-relaxed placeholder:text-gray-800" value={settings.testing_limitation} onChange={e => merge(setSettings)({ testing_limitation: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                            { key: 'allow_duplicates', label: 'Allow Redundant Signals' },
                            { key: 'allow_public_disclosure', label: 'Bypass Confidentiality Fix' },
                        ].map(({ key, label }) => (
                            <label key={key} className="flex items-center gap-4 px-6 py-5 bg-white/[0.02] border border-white/5 rounded-2xl cursor-pointer group/opt hover:bg-white/[0.04] transition-all">
                                <div className="relative">
                                    <input type="checkbox" className="sr-only" checked={settings[key]} onChange={e => merge(setSettings)({ [key]: e.target.checked })} />
                                    <div className={`h-5 w-9 rounded-full transition-all duration-300 ${settings[key] ? 'bg-indigo-600' : 'bg-gray-800'}`} />
                                    <div className={`absolute top-1 left-1 h-3 w-3 rounded-full bg-white transition-all duration-300 ${settings[key] ? 'translate-x-4' : 'translate-x-0'}`} />
                                </div>
                                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest group-hover/opt:text-white transition-all">{label}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </Section>

            <div className="flex flex-col sm:flex-row justify-end items-center gap-6 pb-12 pt-4">
                <button 
                    onClick={() => navigate('/org/programs')} 
                    className="w-full sm:w-auto px-10 py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/5 flex items-center justify-center gap-3"
                >
                    <ArrowRight size={14} className="rotate-180" /> EXIT_CALIBRATION
                </button>
            </div>
        </div>
    );
}
