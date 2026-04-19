import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { programsApi } from '../../../api';
import { PageHeader } from '../../../components/common';
import { Check, ChevronRight, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';

const STEPS = ['Basics', 'Scope', 'Bounty', 'Settings', 'Review'];

function StepIndicator({ current }) {
    return (
        <div className="flex items-center justify-between mb-12 px-2 overflow-x-auto no-scrollbar pb-4 sm:pb-0">
            {STEPS.map((label, i) => (
                <div key={i} className="flex items-center shrink-0">
                    <div className="flex flex-col items-center">
                        <div className={`h-10 w-10 sm:h-12 sm:w-12 rounded-2xl flex items-center justify-center text-[10px] sm:text-xs font-black border-2 transition-all duration-500 ${
                            i < current ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                            : i === current ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5 shadow-xl shadow-indigo-500/10'
                            : 'border-white/5 text-gray-700 bg-white/[0.02]'
                        }`}>
                            {i < current ? <Check size={18} /> : i + 1}
                        </div>
                        <span className={`text-[8px] sm:text-[9px] mt-3 font-black uppercase tracking-[0.2em] transition-colors duration-500 ${i === current ? 'text-indigo-400' : i < current ? 'text-gray-600' : 'text-gray-800'}`}>
                            {label}
                        </span>
                    </div>
                    {i < STEPS.length - 1 && (
                        <div className={`h-px w-6 sm:w-10 md:w-16 mb-6 mx-2 sm:mx-4 transition-colors duration-700 ${i < current ? 'bg-indigo-600' : 'bg-white/5'}`} />
                    )}
                </div>
            ))}
        </div>
    );
}

// ── Step 1: Basics ────────────────────────────────────────────────────────────
function StepBasics({ data, onChange, onNext }) {
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState('');

    const handleNext = async () => {
        if (!data.title.trim()) { setErr('Title is required'); return; }
        setErr('');
        setLoading(true);
        try {
            const res = await programsApi.create({
                title: data.title,
                description: data.description,
                visibility: data.visibility,
            });
            onNext(res.data.program_id);
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to create program');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card p-6 sm:p-10 space-y-8 rounded-[40px] border border-white/5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/[0.02] blur-[80px] pointer-events-none group-hover:bg-indigo-500/5 transition-all" />
            <h3 className="text-lg font-black text-white uppercase tracking-tighter italic">CORE_PARAMETERS</h3>

            <div className="space-y-6 relative z-10">
                <div>
                    <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-3 px-1">Protocol Designation</label>
                    <input
                        className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-xs sm:text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800"
                        placeholder="E.G. MAIN_CORE_NET_V2"
                        value={data.title}
                        onChange={e => onChange({ title: e.target.value })}
                    />
                    {err && <p className="mt-2 text-[10px] font-black text-red-500 uppercase tracking-widest px-2">{err}</p>}
                </div>

                <div>
                    <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-3 px-1">Engagement Intelligence</label>
                    <textarea
                        rows={6}
                        className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 text-xs sm:text-sm text-gray-400 font-mono outline-none focus:border-indigo-500/50 transition-all leading-relaxed placeholder:text-gray-800"
                        placeholder="DEFINE PROTOCOL RULES, SCOPE TARGETS, AND REMEDIATION EXPECTATIONS..."
                        value={data.description}
                        onChange={e => onChange({ description: e.target.value })}
                    />
                </div>

                <div>
                    <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-3 px-1">Visibility_Protocol</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {['PUBLIC', 'PRIVATE'].map(v => (
                            <button
                                key={v}
                                type="button"
                                onClick={() => onChange({ visibility: v })}
                                className={`rounded-2xl border-2 p-4 transition-all duration-300 flex flex-col items-center gap-2 group/btn ${
                                    data.visibility === v
                                        ? 'border-indigo-500/50 bg-indigo-500/10 text-white shadow-xl shadow-indigo-500/10'
                                        : 'border-white/5 bg-white/[0.02] text-gray-600 hover:border-white/10'
                                }`}
                            >
                                <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${data.visibility === v ? 'text-indigo-400' : 'text-gray-600'}`}>{v}</span>
                                <span className="text-[9px] font-black opacity-40 italic">{v === 'PUBLIC' ? 'Global Node Availability' : 'Restricted Ops Overlay'}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-white/5">
                <button 
                    onClick={handleNext} 
                    disabled={loading} 
                    className="px-10 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 group/next"
                >
                    {loading ? <Loader2 className="animate-spin h-4 w-4" /> : <>Next_Phase <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" /></>}
                </button>
            </div>
        </div>
    );
}

// ── Step 2: Scope ─────────────────────────────────────────────────────────────
function StepScope({ programId, scopes, onScopesChange, onNext, onBack }) {
    const [form, setForm] = useState({ asset_identifier: '', instruction_notes: '', is_in_scope: true });
    const [adding, setAdding] = useState(false);
    const [showForm, setShowForm] = useState(false);

    const handleAdd = async () => {
        if (!form.asset_identifier.trim()) return;
        setAdding(true);
        try {
            const res = await programsApi.addScope(programId, form);
            onScopesChange([...scopes, { ...form, scope_id: res.data.scope_id }]);
            setForm({ asset_identifier: '', instruction_notes: '', is_in_scope: true });
            setShowForm(false);
        } catch (e) {
            toast.error('Failed to add scope target');
        } finally {
            setAdding(false);
        }
    };

    return (
        <div className="card p-6 sm:p-10 space-y-8 rounded-[40px] border border-white/5 relative overflow-hidden group min-h-[500px] flex flex-col">
            <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/[0.02] blur-[100px] pointer-events-none group-hover:bg-emerald-500/5 transition-all" />
            
            <div className="space-y-2">
                <h3 className="text-lg font-black text-white uppercase tracking-tighter italic">VULNERABILITY_SCOPE</h3>
                <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest px-1">Enumerate the tactical assets authorized for offensive testing.</p>
            </div>

            <div className="flex-1 space-y-6 relative z-10 pt-4">
                {scopes.length > 0 && (
                    <div className="space-y-3">
                        {scopes.map((s, i) => (
                            <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-2xl group/scope hover:bg-white/[0.04] transition-all gap-4">
                                <div className="flex items-center gap-4">
                                    <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border ${s.is_in_scope ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                                        {s.is_in_scope ? <Shield size={14} /> : <X size={14} />}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs font-black text-white font-mono break-all">{s.asset_identifier}</div>
                                        {s.instruction_notes && <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest mt-1 italic leading-none">{s.instruction_notes}</p>}
                                    </div>
                                </div>
                                <div className="text-[9px] font-black uppercase tracking-widest text-indigo-400/40 sm:text-right italic">AUTHORIZED_TARGET</div>
                            </div>
                        ))}
                    </div>
                )}

                {showForm ? (
                    <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-3xl border border-indigo-500/30 bg-indigo-500/5 p-6 sm:p-8 space-y-6 shadow-2xl shadow-indigo-500/10"
                    >
                        <div className="space-y-4">
                            <div>
                                <label className="block text-[9px] font-black text-indigo-400/60 uppercase tracking-widest mb-2 px-1">Asset Identifier</label>
                                <input
                                    className="w-full bg-black/40 border border-white/5 rounded-xl px-5 py-4 text-[11px] text-white font-mono outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800"
                                    placeholder="DESIGNATE_TARGET (E.G. *.DOMAIN.COM)"
                                    value={form.asset_identifier}
                                    onChange={e => setForm(f => ({ ...f, asset_identifier: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="block text-[9px] font-black text-indigo-400/60 uppercase tracking-widest mb-2 px-1">Operational Instructions</label>
                                <input
                                    className="w-full bg-black/40 border border-white/5 rounded-xl px-5 py-4 text-[11px] text-white font-mono outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-800"
                                    placeholder="E.G. EXCLUDE_API_V2 / 10K_RPM_LIMIT"
                                    value={form.instruction_notes}
                                    onChange={e => setForm(f => ({ ...f, instruction_notes: e.target.value }))}
                                />
                            </div>
                            <label className="flex items-center gap-4 cursor-pointer group/check w-fit">
                                <div className="relative">
                                    <input
                                        type="checkbox"
                                        checked={form.is_in_scope}
                                        onChange={e => setForm(f => ({ ...f, is_in_scope: e.target.checked }))}
                                        className="sr-only"
                                    />
                                    <div className={`h-6 w-11 rounded-full transition-all duration-300 ${form.is_in_scope ? 'bg-indigo-600' : 'bg-gray-800'}`} />
                                    <div className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white transition-all duration-300 ${form.is_in_scope ? 'translate-x-5' : 'translate-x-0'}`} />
                                </div>
                                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest group-hover/check:text-white transition-colors">Confirm Authority</span>
                            </label>
                        </div>
                        <div className="flex gap-4 pt-4 border-t border-white/5">
                            <button onClick={handleAdd} disabled={adding} className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">
                                {adding ? <Loader2 className="animate-spin" size={14} /> : 'APPEND_TARGET'}
                            </button>
                            <button onClick={() => setShowForm(false)} className="px-6 py-4 bg-white/5 hover:bg-white/10 text-gray-500 rounded-2xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap">ABORT</button>
                        </div>
                    </motion.div>
                ) : (
                    <button onClick={() => setShowForm(true)} className="flex items-center gap-4 px-8 py-4 bg-white/[0.02] border border-white/5 rounded-2xl text-[10px] font-black text-indigo-400 uppercase tracking-widest hover:bg-indigo-600/10 hover:border-indigo-500/30 transition-all group/add w-full sm:w-fit">
                        <Plus size={16} className="group-hover:rotate-90 transition-transform" /> NEW_SCOPE_TARGET
                    </button>
                )}
            </div>

            <div className="flex justify-between pt-8 border-t border-white/5 relative z-10">
                <button onClick={onBack} className="px-8 py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">BACK_PROTOCOL</button>
                <div className="flex gap-4 items-center">
                    <button onClick={onNext} className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 group/next">
                        Next_Phase <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Step 3: Bounty ────────────────────────────────────────────────────────────
function StepBounty({ programId, data, onChange, onNext, onBack }) {
    const [loading, setLoading] = useState(false);

    const tiers = [
        { key: 'low', label: 'Low', color: 'text-blue-400' },
        { key: 'medium', label: 'Medium', color: 'text-yellow-400' },
        { key: 'high', label: 'High', color: 'text-orange-400' },
        { key: 'critical', label: 'Critical', color: 'text-red-400' },
    ];

    const handleNext = async () => {
        setLoading(true);
        try {
            await programsApi.update(programId, {
                reward_config: {
                    low_bounty_min: Number(data.low_min), low_bounty_max: Number(data.low_max),
                    medium_bounty_min: Number(data.medium_min), medium_bounty_max: Number(data.medium_max),
                    high_bounty_min: Number(data.high_min), high_bounty_max: Number(data.high_max),
                    critical_bounty_min: Number(data.critical_min), critical_bounty_max: Number(data.critical_max),
                }
            });
            onNext();
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save bounty config');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card p-6 sm:p-10 space-y-8 rounded-[40px] border border-white/5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/[0.02] blur-[100px] pointer-events-none group-hover:bg-red-500/5 transition-all" />
            <h3 className="text-lg font-black text-white uppercase tracking-tighter italic">REWARD_CONFIGURATION</h3>
            <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest px-1">Define economic incentives for vulnerability disclosure (In Satoshi/USD).</p>

            <div className="space-y-10 relative z-10 pt-4">
                {tiers.map(({ key, label, color }) => (
                    <div key={key} className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-10 p-6 bg-white/[0.02] border border-white/5 rounded-3xl group/tier hover:border-white/10 hover:bg-white/[0.03] transition-all">
                        <div className="flex items-center justify-between sm:w-24 shrink-0">
                            <span className={`text-xs sm:text-sm font-black uppercase tracking-widest ${color}`}>{label}</span>
                            <Zap size={14} className={`${color} opacity-20 sm:hidden`} />
                        </div>
                        <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6">
                            <div className="relative group/input flex-1">
                                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-700 text-xs font-black">$</span>
                                <input
                                    type="number"
                                    className="w-full bg-black/40 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-xs font-black text-white outline-none focus:border-indigo-500/50 transition-all font-mono"
                                    placeholder="MIN"
                                    value={data[`${key}_min`]}
                                    onChange={e => onChange({ [`${key}_min`]: e.target.value })}
                                />
                            </div>
                            <div className="hidden sm:block h-px w-6 bg-white/5" />
                            <div className="relative group/input flex-1">
                                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-700 text-xs font-black">$</span>
                                <input
                                    type="number"
                                    className="w-full bg-black/40 border border-white/5 rounded-2xl pl-12 pr-6 py-4 text-xs font-black text-white outline-none focus:border-indigo-500/50 transition-all font-mono"
                                    placeholder="MAX"
                                    value={data[`${key}_max`]}
                                    onChange={e => onChange({ [`${key}_max`]: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex justify-between pt-8 border-t border-white/5 relative z-10">
                <button onClick={onBack} className="px-8 py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">BACK_PROTOCOL</button>
                <button 
                    onClick={handleNext} 
                    disabled={loading} 
                    className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 group/next"
                >
                    {loading ? <Loader2 className="animate-spin h-3 w-3" /> : <>Next_Phase <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" /></>}
                </button>
            </div>
        </div>
    );
}

// ── Step 4: Settings ──────────────────────────────────────────────────────────
function StepSettings({ programId, data, onChange, onNext, onBack }) {
    const [loading, setLoading] = useState(false);

    const handleNext = async () => {
        setLoading(true);
        try {
            await programsApi.update(programId, {
                start_date: data.start_date || undefined,
                end_date: data.end_date || undefined,
                setting: {
                    disclosure_policy: data.disclosure_policy,
                    testing_limitation: data.testing_limitation,
                    allow_duplicates: data.allow_duplicates,
                    allow_public_disclosure: data.allow_public_disclosure,
                }
            });
            onNext();
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save settings');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card p-6 sm:p-10 space-y-8 rounded-[40px] border border-white/5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/[0.02] blur-[100px] pointer-events-none group-hover:bg-purple-500/5 transition-all" />
            <h3 className="text-lg font-black text-white uppercase tracking-tighter italic">CHRONOS_PARAMETERS</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 relative z-10 pt-4">
                <div className="space-y-4">
                    <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Activation_Date</label>
                    <input type="date" className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-xs font-black text-white outline-none focus:border-indigo-500/50 transition-all font-mono" value={data.start_date} onChange={e => onChange({ start_date: e.target.value })} />
                </div>
                <div className="space-y-4">
                    <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest px-1">Expiry_Protocol</label>
                    <input type="date" className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-xs font-black text-white outline-none focus:border-indigo-500/50 transition-all font-mono" value={data.end_date} onChange={e => onChange({ end_date: e.target.value })} />
                </div>
            </div>

            <div className="space-y-6 relative z-10">
                <div className="space-y-4">
                    <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-1 px-1">Disclosure_Protocol_Intelligence</label>
                    <textarea
                        rows={5}
                        className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 text-xs sm:text-sm text-gray-400 font-mono outline-none focus:border-indigo-500/50 transition-all leading-relaxed placeholder:text-gray-800"
                        placeholder="SPECIFY THE CONDITIONS FOR PROTOCOL INTELLIGENCE DISCLOSURE..."
                        value={data.disclosure_policy}
                        onChange={e => onChange({ disclosure_policy: e.target.value })}
                    />
                </div>

                <div className="space-y-4">
                    <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-1 px-1">Tactical_Limitations</label>
                    <textarea
                        rows={4}
                        className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 text-xs sm:text-sm text-gray-400 font-mono outline-none focus:border-indigo-500/50 transition-all leading-relaxed placeholder:text-gray-800"
                        placeholder="E.G. NO_STRESS_TESTING / NO_DATA_EXFILTRATION_BEYOND_POC..."
                        value={data.testing_limitation}
                        onChange={e => onChange({ testing_limitation: e.target.value })}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                    {[
                        { key: 'allow_duplicates', label: 'Allow Redundant Signals' },
                        { key: 'allow_public_disclosure', label: 'Bypass Confidentiality Fix' },
                    ].map(({ key, label }) => (
                        <label key={key} className="flex items-center gap-4 px-6 py-5 bg-white/[0.02] border border-white/5 rounded-2xl cursor-pointer hover:bg-white/[0.05] transition-all group/opt">
                            <div className="relative">
                                <input
                                    type="checkbox"
                                    className="sr-only"
                                    checked={data[key]}
                                    onChange={e => onChange({ [key]: e.target.checked })}
                                />
                                <div className={`h-5 w-9 rounded-full transition-all duration-300 ${data[key] ? 'bg-indigo-600' : 'bg-gray-800'}`} />
                                <div className={`absolute top-1 left-1 h-3 w-3 rounded-full bg-white transition-all duration-300 ${data[key] ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest group-hover/opt:text-white transition-colors">{label}</span>
                        </label>
                    ))}
                </div>
            </div>

            <div className="flex justify-between pt-8 border-t border-white/5 relative z-10">
                <button onClick={onBack} className="px-8 py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">BACK_PROTOCOL</button>
                <button 
                    onClick={handleNext} 
                    disabled={loading} 
                    className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 group/next"
                >
                    {loading ? <Loader2 className="animate-spin h-3 w-3" /> : <>Finalize_Review <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" /></>}
                </button>
            </div>
        </div>
    );
}

// ── Step 5: Review & Publish ──────────────────────────────────────────────────
function Row({ label, value }) {
    if (!value) return null;
    return (
        <div className="flex justify-between py-2 border-b border-gray-800 last:border-0">
            <span className="text-sm text-gray-400">{label}</span>
            <span className="text-sm text-white font-medium max-w-xs text-right">{value}</span>
        </div>
    );
}

function StepReview({ programId, basics, bounty, settings, scopes, onBack, navigate }) {
    const [publishing, setPublishing] = useState(false);

    const handlePublish = async () => {
        setPublishing(true);
        try {
            await programsApi.transitionStatus(programId, 'PUBLISHED');
            toast.success('Program published!');
            navigate('/org/programs');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to publish');
            setPublishing(false);
        }
    };

    const handleSaveDraft = () => {
        toast.success('Program saved as draft');
        navigate('/org/programs');
    };

    return (
        <div className="space-y-10 relative z-10 pb-10">
            <div className="card p-6 sm:p-12 rounded-[48px] border border-white/5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/[0.03] blur-[120px] pointer-events-none" />
                <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tighter italic mb-10 border-b border-white/5 pb-8">PROTOCOL_INTEGRITY_AUDIT</h3>
                
                <div className="space-y-2">
                    <Row label="CORE DESIGNATION" value={basics.title} />
                    <Row label="VISIBILITY_OP" value={basics.visibility} />
                    <Row label="ACTIVATION_ISO" value={settings.start_date} />
                    <Row label="EXPIRY_ISO" value={settings.end_date} />
                    <Row label="SCOPE_DENSITY" value={scopes.length > 0 ? `${scopes.length} TARGETS_VALIDATED` : 'CRITICAL_ERROR: NO_SCOPE'} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8 pt-8 border-t border-white/5">
                    <div className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl">
                        <p className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-2">CRITICAL_CAP</p>
                        <p className="text-xl font-black text-white">${bounty.critical_max}</p>
                    </div>
                    <div className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl">
                        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">VALIDATED_TARGETS</p>
                        <p className="text-xl font-black text-white">{scopes.length}</p>
                    </div>
                </div>

                {settings.disclosure_policy && (
                    <div className="mt-10 p-8 bg-black/40 border border-white/5 rounded-[32px]">
                        <p className="text-[10px] font-black text-gray-700 uppercase tracking-widest mb-4 italic">Operational Policy Overview</p>
                        <p className="text-[11px] sm:text-xs text-gray-500 font-mono leading-relaxed whitespace-pre-wrap line-clamp-6 italic">{settings.disclosure_policy}</p>
                    </div>
                )}
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-6 px-4">
                <button onClick={onBack} className="px-10 py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">BACK_PROTOCOL</button>
                <div className="flex flex-col sm:flex-row gap-4">
                    <button onClick={handleSaveDraft} className="px-10 py-5 bg-white/[0.03] border border-white/5 text-gray-600 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">CACHE_AS_DRAFT</button>
                    <button onClick={handlePublish} disabled={publishing} className="px-12 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-2xl shadow-indigo-600/40 transition-all flex items-center justify-center gap-4 group/publish">
                        {publishing ? <Loader2 className="animate-spin" size={16} /> : <><ShieldCheck size={18} className="group-hover:scale-110 transition-transform" /> COMMIT_DEPLOYMENT</>}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Main wizard ───────────────────────────────────────────────────────────────
export default function CreateProgram() {
    const navigate = useNavigate();
    const [step, setStep] = useState(0);
    const [programId, setProgramId] = useState(null);
    const [scopes, setScopes] = useState([]);

    const [basics, setBasics] = useState({ title: '', description: '', visibility: 'PUBLIC' });
    const [bounty, setBounty] = useState({
        low_min: 50, low_max: 200,
        medium_min: 200, medium_max: 500,
        high_min: 500, high_max: 1000,
        critical_min: 1000, critical_max: 5000,
    });
    const [settings, setSettings] = useState({
        start_date: '', end_date: '',
        disclosure_policy: '', testing_limitation: '',
        allow_duplicates: false, allow_public_disclosure: false,
    });

    const merge = (setter) => (patch) => setter(prev => ({ ...prev, ...patch }));

    return (
        <div className="max-w-2xl mx-auto">
            <PageHeader
                title="Create New Program"
                subtitle="Step-by-step program setup — your progress is saved automatically"
            />

            <StepIndicator current={step} />

            {step === 0 && (
                <StepBasics
                    data={basics}
                    onChange={merge(setBasics)}
                    onNext={(id) => { setProgramId(id); setStep(1); }}
                />
            )}
            {step === 1 && (
                <StepScope
                    programId={programId}
                    scopes={scopes}
                    onScopesChange={setScopes}
                    onNext={() => setStep(2)}
                    onBack={() => setStep(0)}
                />
            )}
            {step === 2 && (
                <StepBounty
                    programId={programId}
                    data={bounty}
                    onChange={merge(setBounty)}
                    onNext={() => setStep(3)}
                    onBack={() => setStep(1)}
                />
            )}
            {step === 3 && (
                <StepSettings
                    programId={programId}
                    data={settings}
                    onChange={merge(setSettings)}
                    onNext={() => setStep(4)}
                    onBack={() => setStep(2)}
                />
            )}
            {step === 4 && (
                <StepReview
                    programId={programId}
                    basics={basics}
                    bounty={bounty}
                    settings={settings}
                    scopes={scopes}
                    onBack={() => setStep(3)}
                    navigate={navigate}
                />
            )}
        </div>
    );
}
