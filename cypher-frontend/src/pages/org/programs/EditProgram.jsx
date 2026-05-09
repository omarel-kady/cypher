import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { programsApi } from '../../../api';
import { PageHeader, LoadingSpinner, StatusBadge } from '../../../components/common';
import {
    Pencil, Check, X, Plus, Loader2, Info, ShieldCheck, Zap, ArrowRight,
    Globe, Lock, Code2, Smartphone, Wifi, Cloud, Database, Bug, Tag, Shield, Calendar
} from 'lucide-react';
import { toast } from 'react-toastify';
import { formatMoney } from '../../../utils/money';


/* ─── Style tokens (match CreateProgram) ─────────────────────────────────────── */
const F  = 'w-full bg-black/50 border border-white/15 rounded-2xl px-5 py-3.5 text-sm text-white outline-none focus:border-indigo-500/60 focus:bg-black/70 transition-all placeholder:text-gray-500 font-medium';
const TA = F + ' leading-relaxed resize-none';
const LBL = 'block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-2';

/* ─── Constants ─────────────────────────────────────────────────────────────── */
const PROGRAM_TYPES = [
    { v: 'WEB',     label: 'Web App',   icon: Globe },
    { v: 'API',     label: 'API',       icon: Code2 },
    { v: 'MOBILE',  label: 'Mobile',    icon: Smartphone },
    { v: 'NETWORK', label: 'Network',   icon: Wifi },
    { v: 'CLOUD',   label: 'Cloud',     icon: Cloud },
    { v: 'OTHER',   label: 'Other',     icon: Bug },
];

const ASSET_TYPES = [
    { v: 'URL',      label: 'Web URL',        icon: Globe },
    { v: 'WILDCARD', label: 'Wildcard',        icon: Globe },
    { v: 'API',      label: 'API Endpoint',    icon: Code2 },
    { v: 'MOBILE',   label: 'Mobile App',      icon: Smartphone },
    { v: 'IP',       label: 'IP / Range',      icon: Wifi },
    { v: 'CLOUD',    label: 'Cloud / S3',      icon: Cloud },
    { v: 'SOURCE',   label: 'Source Code',     icon: Database },
    { v: 'OTHER',    label: 'Other',           icon: Bug },
];

const TIERS = [
    { key: 'low',      label: 'Low',      color: 'text-sky-400',    bg: 'bg-sky-500/5',    border: 'border-sky-500/20'    },
    { key: 'medium',   label: 'Medium',   color: 'text-amber-400',  bg: 'bg-amber-500/5',  border: 'border-amber-500/20'  },
    { key: 'high',     label: 'High',     color: 'text-orange-400', bg: 'bg-orange-500/5', border: 'border-orange-500/20' },
    { key: 'critical', label: 'Critical', color: 'text-red-400',    bg: 'bg-red-500/5',    border: 'border-red-500/20'    },
];

/* ─── TagInput ──────────────────────────────────────────────────────────────── */
function TagInput({ tags, onChange }) {
    const [input, setInput] = useState('');
    const ref = useRef(null);

    const add = (raw) => {
        const tag = raw.trim().toLowerCase().replace(/[^a-z0-9-_.]/g, '');
        if (tag && !tags.includes(tag) && tags.length < 10) onChange([...tags, tag]);
        setInput('');
    };

    const handleKey = (e) => {
        if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(input); }
        if (e.key === 'Backspace' && !input && tags.length > 0) onChange(tags.slice(0, -1));
    };

    return (
        <div
            className="flex flex-wrap gap-2 min-h-[48px] bg-black/50 border border-white/15 rounded-2xl px-4 py-2.5 cursor-text focus-within:border-indigo-500/60 transition-all"
            onClick={() => ref.current?.focus()}
        >
            {tags.map((t, i) => (
                <span key={i} className="flex items-center gap-1.5 bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-widest px-2.5 py-1 rounded-lg">
                    <Tag size={9} />{t}
                    <button type="button" onClick={() => onChange(tags.filter((_, idx) => idx !== i))}
                        className="text-indigo-400/60 hover:text-red-400 transition-colors ml-0.5">
                        <X size={9} />
                    </button>
                </span>
            ))}
            <input
                ref={ref}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                onBlur={() => input && add(input)}
                placeholder={tags.length === 0 ? 'Add keywords… (Enter or comma)' : ''}
                className="flex-1 min-w-[140px] bg-transparent text-sm text-white outline-none placeholder:text-gray-600 font-medium py-0.5"
            />
        </div>
    );
}

/* ─── Toggle ────────────────────────────────────────────────────────────────── */
function Toggle({ checked, onChange, labelOn = 'On', labelOff = 'Off' }) {
    return (
        <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-3 shrink-0">
            <div className={`relative h-6 w-11 rounded-full transition-all duration-300 ${checked ? 'bg-indigo-600' : 'bg-white/10'}`}>
                <div className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white transition-all duration-300 ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
            </div>
            <span className={`text-xs font-semibold uppercase tracking-widest ${checked ? 'text-indigo-300' : 'text-gray-500'}`}>
                {checked ? labelOn : labelOff}
            </span>
        </button>
    );
}

/* ─── Section wrapper ───────────────────────────────────────────────────────── */
function Section({ title, onSave, saving, children, viewContent }) {
    const [editing, setEditing] = useState(false);

    const handleSave = async () => {
        const ok = await onSave();
        if (ok !== false) setEditing(false);
    };

    return (
        <div className="bg-[#0b0d14] border border-white/10 rounded-3xl overflow-hidden shadow-xl reveal-up">
            <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/8 bg-white/[0.02]">
                <div className="flex items-center gap-3">
                    <div className="h-2 w-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
                    <h3 className="text-sm font-semibold text-white uppercase tracking-widest">{title}</h3>
                </div>
                {!editing ? (
                    <button
                        onClick={() => setEditing(true)}
                        className="flex items-center justify-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-widest hover:text-white transition-all border border-white/10 hover:border-white/25 rounded-xl px-5 py-2.5 bg-white/[0.03] hover:bg-white/[0.06] w-full sm:w-auto"
                    >
                        <Pencil size={13} /> Edit
                    </button>
                ) : (
                    <div className="flex gap-2 w-full sm:w-auto">
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-semibold uppercase tracking-widest rounded-xl px-5 py-2.5 transition-all disabled:opacity-50"
                        >
                            {saving ? <Loader2 className="animate-spin" size={13} /> : <Check size={13} />}
                            Save
                        </button>
                        <button
                            onClick={() => setEditing(false)}
                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 text-xs text-gray-400 font-semibold uppercase tracking-widest border border-white/10 hover:bg-white/5 rounded-xl px-5 py-2.5 transition-all"
                        >
                            <X size={13} /> Cancel
                        </button>
                    </div>
                )}
            </div>
            <div className="p-6 sm:p-8">
                {editing ? children : viewContent}
            </div>
        </div>
    );
}

/* ─── ViewRow ───────────────────────────────────────────────────────────────── */
function ViewRow({ label, value }) {
    if (!value && value !== false && value !== 0) return null;
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between py-3 border-b border-white/[0.05] last:border-0 gap-1 sm:gap-6">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">{label}</span>
            <span className="text-sm font-medium text-gray-200 text-right max-w-xs truncate">{String(value)}</span>
        </div>
    );
}

/* ─── Main component ────────────────────────────────────────────────────────── */
export default function EditProgram() {
    const { id: programId } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState('');
    const [programStatus, setProgramStatus] = useState('DRAFT');
    const [transitioning, setTransitioning] = useState(false);
    const [scopes, setScopes] = useState([]);
    const [showScopeForm, setShowScopeForm] = useState(false);
    const [newScope, setNewScope] = useState({ asset_identifier: '', asset_type: 'URL', instruction_notes: '', is_in_scope: true });
    const [addingScope, setAddingScope] = useState(false);

    /* Section states — now aligned with CreateProgram */
    const [basics, setBasics] = useState({
        title: '', description: '', visibility: 'PUBLIC',
        program_type: 'WEB', tags: [], start_date: '', end_date: '',
    });
    const [bounty, setBounty] = useState({
        reward_range: '',
        low_min: '', low_max: '',
        medium_min: '', medium_max: '',
        high_min: '', high_max: '',
        critical_min: '', critical_max: '',
    });
    const [settings, setSettings] = useState({
        disclosure_policy: '', testing_limitation: '',
        allow_duplicates: false, allow_public_disclosure: false,
        safe_harbor: true, max_submissions: '',
        vpn_mode: 'NONE',
        vpn_required_for_submission: false,
        vpn_session_limit: '',
        vpn_monthly_cost: '',
        vpn_notes: '',
    });

    const merge = setter => patch => setter(p => ({ ...p, ...patch }));

    /* ── Load program ─────────────────────────────────────────────────────────── */
    useEffect(() => {
        const load = async () => {
            try {
                const [progRes, scopeRes] = await Promise.all([
                    programsApi.get(programId),
                    programsApi.getScope(programId).catch(() => ({ data: [] })),
                ]);
                const p = progRes.data;
                setProgramStatus(p.status);
                setBasics({
                    title:        p.title        || '',
                    description:  p.description  || '',
                    visibility:   p.visibility   || 'PUBLIC',
                    program_type: p.program_type || 'WEB',
                    tags:         p.tags         || [],
                    start_date:   p.start_date   || '',
                    end_date:     p.end_date     || '',
                });
                if (p.reward_config) {
                    const rc = p.reward_config;
                    setBounty({
                        reward_range:  p.setting?.reward_range || '',
                        low_min:       rc.low?.[0]      ?? '',
                        low_max:       rc.low?.[1]      ?? '',
                        medium_min:    rc.medium?.[0]   ?? '',
                        medium_max:    rc.medium?.[1]   ?? '',
                        high_min:      rc.high?.[0]     ?? '',
                        high_max:      rc.high?.[1]     ?? '',
                        critical_min:  rc.critical?.[0] ?? '',
                        critical_max:  rc.critical?.[1] ?? '',
                    });
                }
                setSettings({
                    disclosure_policy:     p.setting?.disclosure_policy     || '',
                    testing_limitation:    p.setting?.testing_limitation    || '',
                    allow_duplicates:      p.setting?.allow_duplicates      || false,
                    allow_public_disclosure: p.setting?.allow_public_disclosure || false,
                    safe_harbor:           p.setting?.safe_harbor           ?? true,
                    max_submissions:       p.setting?.max_submissions_per_researcher || '',
                    vpn_mode:              p.vpn_mode || 'NONE',
                    vpn_required_for_submission: !!p.vpn_required_for_submission,
                    vpn_session_limit:     p.vpn_session_limit || '',
                    vpn_monthly_cost:      p.vpn_monthly_cost || '',
                    vpn_notes:             p.vpn_notes || '',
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
    }, [programId, navigate]);

    /* ── Save handlers ──────────────────────────────────────────────────────────── */
    const saveBasics = async () => {
        setSaving('basics');
        try {
            await programsApi.update(programId, {
                title:       basics.title,
                description: basics.description,
                program_type: basics.program_type,
                tags:        basics.tags || [],
                visibility:  basics.visibility,
                ...(basics.start_date && { start_date: basics.start_date }),
                ...(basics.end_date   && { end_date:   basics.end_date   }),
            });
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
                    low_bounty_min:      Number(bounty.low_min),
                    low_bounty_max:      Number(bounty.low_max),
                    medium_bounty_min:   Number(bounty.medium_min),
                    medium_bounty_max:   Number(bounty.medium_max),
                    high_bounty_min:     Number(bounty.high_min),
                    high_bounty_max:     Number(bounty.high_max),
                    critical_bounty_min: Number(bounty.critical_min),
                    critical_bounty_max: Number(bounty.critical_max),
                },
                setting: {
                    reward_range:            bounty.reward_range,
                    disclosure_policy:       settings.disclosure_policy,
                    testing_limitation:      settings.testing_limitation,
                    allow_duplicates:        settings.allow_duplicates,
                    allow_public_disclosure: settings.allow_public_disclosure,
                    safe_harbor:             settings.safe_harbor,
                    max_submissions_per_researcher: settings.max_submissions || undefined,
                },
                vpn_mode: settings.vpn_mode || 'NONE',
                vpn_enabled: (settings.vpn_mode || 'NONE') !== 'NONE',
                vpn_required_for_submission: !!settings.vpn_required_for_submission,
                vpn_session_limit: settings.vpn_session_limit || null,
                vpn_monthly_cost: settings.vpn_monthly_cost || null,
                vpn_notes: settings.vpn_notes || null,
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
                setting: {
                    reward_range:            bounty.reward_range,
                    disclosure_policy:       settings.disclosure_policy,
                    testing_limitation:      settings.testing_limitation,
                    allow_duplicates:        settings.allow_duplicates,
                    allow_public_disclosure: settings.allow_public_disclosure,
                    safe_harbor:             settings.safe_harbor,
                    max_submissions_per_researcher: settings.max_submissions || undefined,
                },
            });
            toast.success('Settings saved');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save settings');
            return false;
        } finally { setSaving(''); }
    };

    /* ── Scope ───────────────────────────────────────────────────────────────── */
    const addScope = async () => {
        if (!newScope.asset_identifier.trim()) return;
        setAddingScope(true);
        try {
            const notes = newScope.asset_type && newScope.asset_type !== 'OTHER'
                ? `[${newScope.asset_type}]${newScope.instruction_notes ? ' ' + newScope.instruction_notes : ''}`
                : newScope.instruction_notes || '';
            const res = await programsApi.addScope(programId, {
                asset_identifier:  newScope.asset_identifier,
                instruction_notes: notes || null,
                is_in_scope:       newScope.is_in_scope,
            });
            setScopes(s => [...s, { ...newScope, scope_id: res.data.scope_id }]);
            setNewScope({ asset_identifier: '', asset_type: 'URL', instruction_notes: '', is_in_scope: true });
            setShowScopeForm(false);
            toast.success('Target added');
        } catch {
            toast.error('Failed to add target');
        } finally { setAddingScope(false); }
    };

    /* ── Status transitions ──────────────────────────────────────────────────── */
    const transitions = {
        DRAFT:     { next: 'PUBLISHED', label: 'Publish Program', color: 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20' },
        PUBLISHED: { next: 'CLOSED',    label: 'Close Program',   color: 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/20'  },
        CLOSED:    { next: 'ARCHIVED',  label: 'Archive Program', color: 'bg-gray-600 hover:bg-gray-500 shadow-gray-600/20'   },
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
        <div className="max-w-3xl mx-auto space-y-4">
            <PageHeader
                title={basics.title || 'Edit Program'}
                subtitle="Click Edit on any section to make changes"
                variant="premium"
            />

            {/* ── Status bar ─────────────────────────────────────────────── */}
            <div className="bg-[#0b0d14] border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5 relative overflow-hidden shadow-xl">
                <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/[0.04] blur-[60px] pointer-events-none" />
                <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="flex flex-col gap-1">
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Status</span>
                        <StatusBadge status={programStatus} />
                    </div>
                </div>
                {transition ? (
                    <button
                        onClick={handleTransition}
                        disabled={transitioning}
                        className={`w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-3 rounded-2xl text-white text-xs font-semibold uppercase tracking-widest shadow-lg transition-all disabled:opacity-50 ${transition.color}`}
                    >
                        {transitioning ? <Loader2 className="animate-spin" size={14} /> : transition.label}
                    </button>
                ) : (
                    <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-widest bg-white/[0.03] px-5 py-3 rounded-xl border border-white/8 w-full sm:w-auto justify-center">
                        <Info size={13} /> Terminal state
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
                        <ViewRow label="Title"      value={basics.title} />
                        <ViewRow label="Type"       value={basics.program_type} />
                        <ViewRow label="Visibility" value={basics.visibility} />
                        <ViewRow label="Start Date" value={basics.start_date || 'Immediate'} />
                        <ViewRow label="End Date"   value={basics.end_date   || 'No expiry'} />
                        {basics.description && (
                            <div className="pt-3">
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Description</p>
                                <p className="text-sm text-gray-400 leading-relaxed line-clamp-4">{basics.description}</p>
                            </div>
                        )}
                        {(basics.tags || []).length > 0 && (
                            <div className="pt-3 flex flex-wrap gap-1.5">
                                {basics.tags.map((t, i) => (
                                    <span key={i} className="flex items-center gap-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-widest px-2 py-0.5 rounded-lg">
                                        <Tag size={8} />{t}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                }
            >
                <div className="space-y-5">
                    {/* Program Type */}
                    <div>
                        <label className={LBL}>Program Type</label>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                            {PROGRAM_TYPES.map(({ v, label, icon: Icon }) => (
                                <button key={v} type="button" onClick={() => merge(setBasics)({ program_type: v })}
                                    className={`flex flex-col items-center gap-2 p-3 rounded-2xl border text-center transition-all ${
                                        basics.program_type === v
                                            ? 'border-indigo-500/60 bg-indigo-500/15 text-indigo-300'
                                            : 'border-white/10 bg-white/[0.02] text-gray-500 hover:border-white/20 hover:text-gray-300'
                                    }`}>
                                    <Icon size={15} />
                                    <span className="text-xs font-semibold uppercase tracking-widest leading-tight">{label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Title */}
                    <div>
                        <label className={LBL}>Program Title</label>
                        <input className={F} value={basics.title}
                            onChange={e => merge(setBasics)({ title: e.target.value })}
                            placeholder="e.g. Main Web Application Bug Bounty" />
                    </div>

                    {/* Description */}
                    <div>
                        <label className={LBL}>Description</label>
                        <textarea rows={5} className={TA} value={basics.description}
                            onChange={e => merge(setBasics)({ description: e.target.value })}
                            placeholder="Describe program goals, rules, and remediation expectations..." />
                    </div>

                    {/* Tags */}
                    <div>
                        <label className={LBL}>Tags / Keywords</label>
                        <TagInput tags={basics.tags || []} onChange={v => merge(setBasics)({ tags: v })} />
                        <p className="mt-1.5 text-xs font-semibold text-gray-600 uppercase tracking-widest">Up to 10 tags · letters, numbers, hyphens only</p>
                    </div>

                    {/* Visibility */}
                    <div>
                        <label className={LBL}>Visibility</label>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { v: 'PUBLIC',  icon: Globe, title: 'Public',  sub: 'Listed — any researcher can apply' },
                                { v: 'PRIVATE', icon: Lock,  title: 'Private', sub: 'Unlisted — invite only' },
                            ].map(({ v, icon: Icon, title, sub }) => (
                                <button key={v} type="button" onClick={() => merge(setBasics)({ visibility: v })}
                                    className={`flex flex-col items-start gap-2.5 p-4 rounded-2xl border-2 transition-all ${
                                        basics.visibility === v
                                            ? 'border-indigo-500/60 bg-indigo-500/10'
                                            : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                                    }`}>
                                    <Icon size={16} className={basics.visibility === v ? 'text-indigo-400' : 'text-gray-500'} />
                                    <div>
                                        <div className={`text-sm font-semibold uppercase tracking-widest ${basics.visibility === v ? 'text-white' : 'text-gray-400'}`}>{title}</div>
                                        <div className={`text-xs font-semibold uppercase tracking-widest mt-0.5 ${basics.visibility === v ? 'text-indigo-400/70' : 'text-gray-600'}`}>{sub}</div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Dates */}
                    <div>
                        <label className={LBL}>Program Duration</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <div className="relative">
                                    <Calendar size={13} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none z-10" />
                                    <input type="date" className={F + ' pl-10'} value={basics.start_date}
                                        onChange={e => merge(setBasics)({ start_date: e.target.value })} />
                                </div>
                                <p className="mt-1.5 text-xs font-semibold text-gray-600 uppercase tracking-widest">Start date — blank = immediate</p>
                            </div>
                            <div>
                                <div className="relative">
                                    <Calendar size={13} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none z-10" />
                                    <input type="date" className={F + ' pl-10'} value={basics.end_date}
                                        onChange={e => merge(setBasics)({ end_date: e.target.value })} />
                                </div>
                                <p className="mt-1.5 text-xs font-semibold text-gray-600 uppercase tracking-widest">End date — blank = no expiry</p>
                            </div>
                        </div>
                    </div>
                </div>
            </Section>

            {/* ── Scope ─────────────────────────────────────────────────── */}
            <div className="bg-[#0b0d14] border border-white/10 rounded-3xl overflow-hidden shadow-xl reveal-up">
                <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/8 bg-white/[0.02]">
                    <div className="flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                        <h3 className="text-sm font-semibold text-white uppercase tracking-widest">Vulnerability Scope</h3>
                    </div>
                    <button
                        onClick={() => setShowScopeForm(s => !s)}
                        className="flex items-center justify-center gap-2 text-xs font-semibold text-indigo-300 uppercase tracking-widest hover:text-white transition-all border border-indigo-500/30 hover:border-indigo-500/60 rounded-xl px-5 py-2.5 bg-indigo-500/5 hover:bg-indigo-500/10 w-full sm:w-auto"
                    >
                        <Plus size={13} className={`${showScopeForm ? 'rotate-45' : ''} transition-transform`} />
                        {showScopeForm ? 'Cancel' : 'Add Target'}
                    </button>
                </div>

                <div className="p-6 sm:p-8 space-y-4">
                    {/* In-scope */}
                    {scopes.filter(s => s.is_in_scope).length > 0 && (
                        <div className="space-y-2">
                            <div className="text-xs font-semibold text-emerald-500 uppercase tracking-widest px-1">
                                In Scope ({scopes.filter(s => s.is_in_scope).length})
                            </div>
                            {scopes.filter(s => s.is_in_scope).map((s, i) => {
                                const typeMatch = s.instruction_notes?.match(/^\[([A-Z]+)\]/);
                                const assetType = typeMatch ? typeMatch[1] : 'OTHER';
                                const TypeIcon = ASSET_TYPES.find(a => a.v === assetType)?.icon ?? Shield;
                                return (
                                    <div key={i} className="flex items-center gap-4 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl">
                                        <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                                            <TypeIcon size={14} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-mono font-semibold text-white truncate">{s.asset_identifier}</div>
                                            {s.instruction_notes && (
                                                <div className="text-xs text-gray-500 truncate mt-0.5">
                                                    {s.instruction_notes.replace(/^\[[A-Z]+\]\s?/, '')}
                                                </div>
                                            )}
                                        </div>
                                        <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full uppercase tracking-widest shrink-0">
                                            {ASSET_TYPES.find(a => a.v === assetType)?.label ?? assetType}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Out-of-scope */}
                    {scopes.filter(s => !s.is_in_scope).length > 0 && (
                        <div className="space-y-2">
                            <div className="text-xs font-semibold text-red-500 uppercase tracking-widest px-1">
                                Out of Scope ({scopes.filter(s => !s.is_in_scope).length})
                            </div>
                            {scopes.filter(s => !s.is_in_scope).map((s, i) => (
                                <div key={i} className="flex items-center gap-4 p-4 bg-red-500/5 border border-red-500/20 rounded-2xl">
                                    <div className="w-8 h-8 rounded-xl bg-red-500/15 border border-red-500/25 flex items-center justify-center text-red-400 shrink-0">
                                        <X size={14} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-mono font-semibold text-white truncate">{s.asset_identifier}</div>
                                        {s.instruction_notes && (
                                            <div className="text-xs text-gray-500 truncate mt-0.5">
                                                {s.instruction_notes.replace(/^\[[A-Z]+\]\s?/, '')}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-1 rounded-full uppercase tracking-widest shrink-0">
                                        Out of Scope
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {scopes.length === 0 && !showScopeForm && (
                        <div className="py-10 text-center border-2 border-dashed border-white/8 rounded-2xl">
                            <p className="text-sm text-gray-600">No scope targets defined yet</p>
                            <p className="text-xs text-gray-700 mt-1 uppercase tracking-widest font-semibold">Click "Add Target" to get started</p>
                        </div>
                    )}

                    {showScopeForm && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-indigo-500/5 border border-indigo-500/20 rounded-2xl p-5 space-y-4"
                        >
                            {/* Asset type */}
                            <div>
                                <label className={LBL}>Asset Type</label>
                                <div className="grid grid-cols-4 gap-2">
                                    {ASSET_TYPES.map(({ v, label, icon: Icon }) => (
                                        <button key={v} type="button"
                                            onClick={() => setNewScope(s => ({ ...s, asset_type: v }))}
                                            className={`flex flex-col items-center gap-1.5 py-2.5 px-2 rounded-xl border text-center transition-all ${
                                                newScope.asset_type === v
                                                    ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-300'
                                                    : 'border-white/10 bg-white/[0.02] text-gray-500 hover:text-gray-300 hover:border-white/20'
                                            }`}>
                                            <Icon size={13} />
                                            <span className="text-xs font-semibold uppercase tracking-widest leading-tight">{label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Identifier */}
                            <div>
                                <label className={LBL}>Asset Identifier</label>
                                <input className={F}
                                    placeholder={
                                        newScope.asset_type === 'WILDCARD' ? '*.example.com' :
                                        newScope.asset_type === 'IP'       ? '10.0.0.0/24' :
                                        newScope.asset_type === 'API'      ? 'https://api.example.com/v2' :
                                        'https://app.example.com'
                                    }
                                    value={newScope.asset_identifier}
                                    onChange={e => setNewScope(s => ({ ...s, asset_identifier: e.target.value }))}
                                    onKeyDown={e => e.key === 'Enter' && addScope()}
                                />
                            </div>

                            {/* Notes */}
                            <div>
                                <label className={LBL}>Notes / Limitations (optional)</label>
                                <input className={F}
                                    placeholder="e.g. Rate limit to 10 req/s, exclude /api/admin"
                                    value={newScope.instruction_notes}
                                    onChange={e => setNewScope(s => ({ ...s, instruction_notes: e.target.value }))}
                                />
                            </div>

                            <div className="flex items-center justify-between pt-1">
                                <Toggle
                                    checked={newScope.is_in_scope}
                                    onChange={v => setNewScope(s => ({ ...s, is_in_scope: v }))}
                                    labelOn="In Scope"
                                    labelOff="Out of Scope"
                                />
                                <div className="flex gap-2">
                                    <button type="button" onClick={() => setShowScopeForm(false)}
                                        className="px-5 py-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl text-xs font-semibold uppercase tracking-widest transition-all">
                                        Cancel
                                    </button>
                                    <button type="button" onClick={addScope} disabled={addingScope || !newScope.asset_identifier.trim()}
                                        className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold uppercase tracking-widest transition-all flex items-center gap-2">
                                        {addingScope ? <Loader2 className="animate-spin" size={12} /> : null}
                                        Add
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* ── Bounty ────────────────────────────────────────────────── */}
            <Section
                title="Bounty Configuration"
                saving={saving === 'bounty'}
                onSave={isDraft ? saveBounty : () => {}}
                viewContent={
                    <div className="space-y-4">
                        {bounty.reward_range && (
                            <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-1">Listing Summary</p>
                                    <p className="text-sm font-medium text-white">{bounty.reward_range}</p>
                                </div>
                                <Zap size={18} className="text-indigo-400/30" />
                            </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {TIERS.map(({ key, label, color, bg, border }) => (
                                <div key={key} className={`p-4 rounded-2xl border ${bg} ${border} flex flex-col gap-1.5`}>
                                    <span className={`text-xs font-semibold uppercase tracking-widest ${color}`}>{label}</span>
                                    <span className="text-lg font-bold text-white font-mono">
                                        {bounty[`${key}_min`] && bounty[`${key}_max`]
                                            ? `${formatMoney(Number(bounty[`${key}_min`]))} – ${formatMoney(Number(bounty[`${key}_max`]))}`
                                            : <span className="text-gray-600 text-sm">Not set</span>}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                }
            >
                {!isDraft && (
                    <div className="flex items-start gap-3 rounded-2xl bg-amber-500/5 border border-amber-500/15 px-5 py-4 mb-5">
                        <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                        <p className="text-xs font-medium text-amber-400/80">Bounty changes are restricted. Program must be in <strong>Draft</strong> mode to modify reward values.</p>
                    </div>
                )}
                <div className="space-y-4">
                    <div>
                        <label className={LBL}>Bounty Summary (shown on listing)</label>
                        <input className={`${F} ${!isDraft ? 'opacity-40 cursor-not-allowed' : ''}`}
                            placeholder="e.g. Up to 250,000 EGP per vulnerability"
                            disabled={!isDraft}
                            value={bounty.reward_range}
                            onChange={e => merge(setBounty)({ reward_range: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                        {TIERS.map(({ key, label, color, bg, border }) => (
                            <div key={key} className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 ${bg} border ${border} rounded-2xl`}>
                                <div className="flex items-center gap-2 sm:w-24 shrink-0">
                                    <Zap size={13} className={color} />
                                    <span className={`text-sm font-semibold uppercase tracking-widest ${color}`}>{label}</span>
                                </div>
                                <div className="flex-1 flex items-center gap-3">
                                    <div className="relative flex-1">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-xs font-bold">EGP</span>
                                        <input type="number" min="0"
                                            className={`${F} pl-12 ${!isDraft ? 'opacity-40 cursor-not-allowed' : ''}`}
                                            placeholder="Min" disabled={!isDraft}
                                            value={bounty[`${key}_min`]}
                                            onChange={e => merge(setBounty)({ [`${key}_min`]: e.target.value })} />
                                    </div>
                                    <span className="text-gray-600 font-semibold shrink-0">—</span>
                                    <div className="relative flex-1">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-xs font-bold">EGP</span>
                                        <input type="number" min="0"
                                            className={`${F} pl-12 ${!isDraft ? 'opacity-40 cursor-not-allowed' : ''}`}
                                            placeholder="Max" disabled={!isDraft}
                                            value={bounty[`${key}_max`]}
                                            onChange={e => merge(setBounty)({ [`${key}_max`]: e.target.value })} />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Section>

            {/* ── Settings ──────────────────────────────────────────────── */}
            <Section
                title="Policies & Settings"
                saving={saving === 'settings'}
                onSave={saveSettings}
                viewContent={
                    <div className="space-y-1">
                        <ViewRow label="Duplicate Reports" value={settings.allow_duplicates ? 'Accepted' : 'Rejected'} />
                        <ViewRow label="Public Disclosure" value={settings.allow_public_disclosure ? 'Allowed after fix' : 'Not allowed'} />
                        <ViewRow label="Safe Harbor"       value={settings.safe_harbor ? 'Guaranteed' : 'Not specified'} />
                        <ViewRow label="Max Submissions"   value={settings.max_submissions || 'Unlimited'} />
                        <ViewRow label="VPN Mode"          value={settings.vpn_mode === 'NONE' ? 'No VPN' : settings.vpn_mode} />
                        {settings.vpn_mode !== 'NONE' && <ViewRow label="VPN Required" value={settings.vpn_required_for_submission ? 'Required for reports' : 'Optional for reports'} />}
                        {settings.disclosure_policy && (
                            <div className="pt-3 p-4 bg-white/[0.02] border border-white/8 rounded-2xl mt-3">
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Disclosure Policy</p>
                                <p className="text-sm text-gray-400 leading-relaxed line-clamp-3">{settings.disclosure_policy}</p>
                            </div>
                        )}
                        {settings.testing_limitation && (
                            <div className="p-4 bg-white/[0.02] border border-white/8 rounded-2xl mt-2">
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Testing Limitations</p>
                                <p className="text-sm text-gray-400 leading-relaxed line-clamp-3">{settings.testing_limitation}</p>
                            </div>
                        )}
                    </div>
                }
            >
                <div className="space-y-5">
                    {/* Toggles */}
                    <div>
                        <label className={LBL}>Submission Policies</label>
                        <div className="space-y-3">
                            {[
                                { key: 'allow_duplicates',        label: 'Accept Duplicate Reports',  sub: 'Allow researchers to submit reports for already-known issues'   },
                                { key: 'allow_public_disclosure', label: 'Allow Public Disclosure',   sub: 'Researchers may publish findings after remediation confirmation' },
                                { key: 'safe_harbor',             label: 'Safe Harbor Guarantee',    sub: 'Legal protection for researchers acting in good faith within scope' },
                            ].map(({ key, label, sub }) => (
                                <div key={key} className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/8 rounded-2xl gap-4">
                                    <div>
                                        <div className="text-sm font-semibold text-white">{label}</div>
                                        <div className="text-xs font-medium text-gray-500 mt-0.5 leading-relaxed">{sub}</div>
                                    </div>
                                    <Toggle checked={!!settings[key]} onChange={v => merge(setSettings)({ [key]: v })} labelOn="On" labelOff="Off" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Max submissions */}
                    <div>
                        <label className={LBL}>Max Submissions per Researcher <span className="text-gray-600 normal-case tracking-normal font-medium text-xs">— optional</span></label>
                        <input type="number" min="1" max="1000" className={F}
                            placeholder="e.g. 50 (leave blank for unlimited)"
                            value={settings.max_submissions || ''}
                            onChange={e => merge(setSettings)({ max_submissions: e.target.value })} />
                    </div>

                    {/* Disclosure */}
                    <div>
                        <label className={LBL}>Disclosure Policy</label>
                        <textarea rows={4} className={TA}
                            placeholder="Specify when and how researchers may disclose vulnerabilities publicly..."
                            value={settings.disclosure_policy}
                            onChange={e => merge(setSettings)({ disclosure_policy: e.target.value })} />
                    </div>

                    {/* Testing limitations */}
                    <div>
                        <label className={LBL}>Testing Limitations</label>
                        <textarea rows={5} className={TA}
                            placeholder={"Outline what is prohibited during testing.\n\nExample:\n- No automated scanning\n- No accessing real user data\n- No denial-of-service"}
                            value={settings.testing_limitation}
                            onChange={e => merge(setSettings)({ testing_limitation: e.target.value })} />
                    </div>

                    <div className="pt-5 border-t border-white/5 space-y-4">
                        <label className={LBL}>VPN Access Mode</label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {[
                                { value: 'NONE', title: 'No VPN', icon: Globe },
                                { value: 'ORG_MANAGED', title: 'Org VPN', icon: Wifi },
                                { value: 'CYPHER_MANAGED', title: 'Cypher VPN', icon: ShieldCheck },
                            ].map(({ value, title, icon: Icon }) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => merge(setSettings)({ vpn_mode: value })}
                                    className={`p-4 rounded-2xl border text-left transition-all ${
                                        settings.vpn_mode === value ? 'border-indigo-500/60 bg-indigo-500/10' : 'border-white/10 bg-white/[0.02]'
                                    }`}
                                >
                                    <Icon className="w-5 h-5 text-indigo-400 mb-2" />
                                    <p className="text-sm font-semibold text-white">{title}</p>
                                </button>
                            ))}
                        </div>
                        {settings.vpn_mode !== 'NONE' && (
                            <>
                                <textarea rows={3} className={TA} placeholder="VPN notes or access scope"
                                    value={settings.vpn_notes || ''}
                                    onChange={e => merge(setSettings)({ vpn_notes: e.target.value })} />
                                <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/8 rounded-2xl gap-4">
                                    <div>
                                        <div className="text-sm font-semibold text-white">Require VPN for report submission</div>
                                        <div className="text-xs font-medium text-gray-500 mt-0.5">Requires a VPN session in the last 24 hours.</div>
                                    </div>
                                    <Toggle checked={!!settings.vpn_required_for_submission} onChange={v => merge(setSettings)({ vpn_required_for_submission: v })} labelOn="On" labelOff="Off" />
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </Section>

            {/* ── Footer ───────────────────────────────────────────────── */}
            <div className="flex justify-end pb-10 pt-2">
                <button
                    onClick={() => navigate('/org/programs')}
                    className="flex items-center gap-2 px-8 py-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl text-sm font-semibold uppercase tracking-widest transition-all border border-white/8"
                >
                    <ArrowRight size={14} className="rotate-180" /> Back to Programs
                </button>
            </div>
        </div>
    );
}
