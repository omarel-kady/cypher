import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { programsApi, orgsApi } from '../../../api';
import { PageHeader } from '../../../components/common';
import {
    Check, ChevronRight, ChevronLeft, Loader2, Plus, X, Shield,
    ShieldCheck, Globe, Lock, Zap, FileText, Target, Settings2,
    ClipboardList, Trash2, AlertTriangle, DollarSign, Calendar,
    Code2, Smartphone, Wifi, Cloud, Database, Bug, Tag, Edit2, RotateCcw,
    TrendingUp
} from 'lucide-react';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { PremiumDropdown } from '../../../components/PremiumUI';
import PremiumDatePicker from '../../../components/PremiumDatePicker';
import { formatMoney } from '../../../utils/money';

/* ── Style tokens ────────────────────────────────────────────── */
const F = 'w-full bg-black/50 border border-white/10 rounded-2xl px-5 py-3.5 text-sm text-white outline-none focus:border-indigo-500/60 focus:bg-black/70 transition-all placeholder:text-gray-400 font-medium break-words';
const SEL = F + ' appearance-none cursor-pointer';
const LBL = 'block text-xs text-gray-500 mb-1.5';
const CARD = 'bg-white/[0.02] border border-white/5 rounded-2xl p-5 relative overflow-hidden group/card';

const STEPS = [
    { label: 'Basics',   icon: FileText   },
    { label: 'Scope',    icon: Target     },
    { label: 'Bounty',   icon: DollarSign },
    { label: 'Settings', icon: Settings2  },
    { label: 'Review',   icon: ClipboardList },
];

const ASSET_TYPES = [
    { v: 'URL',      label: 'Web URL',         icon: Globe },
    { v: 'WILDCARD', label: 'Wildcard Domain',  icon: Globe },
    { v: 'API',      label: 'API Endpoint',     icon: Code2 },
    { v: 'MOBILE',   label: 'Mobile App',       icon: Smartphone },
    { v: 'IP',       label: 'IP / IP Range',    icon: Wifi },
    { v: 'CLOUD',    label: 'Cloud / S3',       icon: Cloud },
    { v: 'SOURCE',   label: 'Source Code',      icon: Database },
    { v: 'OTHER',    label: 'Other',            icon: Bug },
];

const PROGRAM_TYPES = [
    { v: 'WEB',     label: 'Web Application', icon: Globe },
    { v: 'API',     label: 'API / Backend',   icon: Code2 },
    { v: 'MOBILE',  label: 'Mobile App',      icon: Smartphone },
    { v: 'NETWORK', label: 'Network / Infra', icon: Wifi },
    { v: 'CLOUD',   label: 'Cloud Services',  icon: Cloud },
    { v: 'OTHER',   label: 'Other',           icon: Bug },
];

const BOUNTY_PRESETS = {
    starter:    { label: 'Starter', sub: 'Essential Coverage', hoverBorder: 'hover:border-sky-500/30', hoverBg: 'hover:bg-sky-500/5', low_min:2500,  low_max:10000,  medium_min:10000,  medium_max:50000,   high_min:50000,   high_max:150000,  critical_min:150000,  critical_max:500000 },
    standard:   { label: 'Standard', sub: 'Industry Average', hoverBorder: 'hover:border-amber-500/30', hoverBg: 'hover:bg-amber-500/5', low_min:5000,  low_max:25000,  medium_min:25000,  medium_max:125000,  high_min:125000,  high_max:375000,  critical_min:375000,  critical_max:1250000 },
    premium:    { label: 'Premium', sub: 'High Engagement', hoverBorder: 'hover:border-orange-500/30', hoverBg: 'hover:bg-orange-500/5', low_min:15000, low_max:75000,  medium_min:75000,  medium_max:375000,  high_min:375000,  high_max:1000000, critical_min:1000000, critical_max:3750000 },
    enterprise: { label: 'Enterprise', sub: 'Maximum Security', hoverBorder: 'hover:border-red-500/30', hoverBg: 'hover:bg-red-500/5', low_min:50000, low_max:250000, medium_min:250000, medium_max:1000000, high_min:1000000, high_max:3000000, critical_min:3000000, critical_max:10000000 },
};

/* ── Validation Schemas ──────────────────────────────────────── */
const basicsSchema = z.object({
    title: z.string().min(5, 'Title must be at least 5 characters').max(100),
    description: z.string().min(20, 'Description should be at least 20 characters for clarity'),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
}).refine(data => {
    if (data.start_date && data.end_date) {
        return new Date(data.start_date) < new Date(data.end_date);
    }
    return true;
}, { message: "End date must be after start date", path: ["end_date"] });

const bountySchema = z.object({
    low_min: z.number().min(0), low_max: z.number().min(0),
    medium_min: z.number().min(0), medium_max: z.number().min(0),
    high_min: z.number().min(0), high_max: z.number().min(0),
    critical_min: z.number().min(0), critical_max: z.number().min(0),
}).refine(d => d.low_min <= d.low_max, { message: "Min must be <= Max", path: ["low_max"] })
  .refine(d => d.medium_min <= d.medium_max, { message: "Min must be <= Max", path: ["medium_max"] })
  .refine(d => d.high_min <= d.high_max, { message: "Min must be <= Max", path: ["high_max"] })
  .refine(d => d.critical_min <= d.critical_max, { message: "Min must be <= Max", path: ["critical_max"] })
  .refine(d => d.low_max <= d.medium_min, { message: "Low max must be <= Medium min", path: ["medium_min"] })
  .refine(d => d.medium_max <= d.high_min, { message: "Medium max must be <= High min", path: ["high_min"] })
  .refine(d => d.high_max <= d.critical_min, { message: "High max must be <= Critical min", path: ["critical_min"] });

/* ── Toggle ──────────────────────────────────────────────────── */
function Toggle({ checked, onChange, labelOn = 'Yes', labelOff = 'No' }) {
    return (
        <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-3">
            <div className={`relative h-6 w-11 rounded-full transition-all duration-300 ${checked ? 'bg-indigo-600' : 'bg-white/10'}`}>
                <div className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white transition-all duration-300 ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
            </div>
            <span className={`text-sm font-semibold uppercase tracking-widest ${checked ? 'text-indigo-300' : 'text-gray-400'}`}>
                {checked ? labelOn : labelOff}
            </span>
        </button>
    );
}

function VPNSettings({ data, onChange }) {
    const modes = [
        { value: 'NONE', title: 'No VPN', description: 'Public or internet-facing targets', icon: Globe },
        { value: 'ORG_MANAGED', title: 'Organization VPN', description: 'Upload your own credentials and configs', icon: Wifi },
        { value: 'CYPHER_MANAGED', title: 'Cypher VPN', description: '750 EGP per active researcher per month', icon: ShieldCheck, badge: 'Premium' },
    ];
    return (
        <div className="pt-6 border-t border-white/5">
            <label className={LBL}>VPN Access Mode</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {modes.map(({ value, title, description, icon: Icon, badge }) => (
                    <button
                        key={value}
                        type="button"
                        onClick={() => onChange({ vpn_mode: value })}
                        className={`relative text-left p-4 rounded-2xl border transition-all ${
                            data.vpn_mode === value ? 'border-indigo-500/60 bg-indigo-500/10' : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                        }`}
                    >
                        {badge && <span className="absolute top-3 right-3 text-[10px] font-semibold uppercase tracking-widest text-indigo-300 bg-indigo-500/15 px-2 py-0.5 rounded-full">{badge}</span>}
                        <Icon className="w-5 h-5 text-indigo-400 mb-2" />
                        <p className="text-sm font-semibold text-white">{title}</p>
                        <p className="text-xs text-gray-400 mt-1 leading-relaxed">{description}</p>
                    </button>
                ))}
            </div>
            {data.vpn_mode === 'CYPHER_MANAGED' && (
                <div className="mt-4 p-4 bg-indigo-500/10 border border-indigo-500/25 rounded-2xl space-y-3">
                    <p className="text-sm text-indigo-200">Cypher provisions WireGuard access. Billing is charged from your organization wallet.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs text-gray-500 mb-1.5">Max concurrent sessions</label>
                            <input type="number" min="1" className={F} value={data.vpn_session_limit || ''} onChange={e => onChange({ vpn_session_limit: e.target.value ? Number(e.target.value) : null })} />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 mb-1.5">Monthly cost override</label>
                            <input type="number" min="0" className={F} value={data.vpn_monthly_cost || ''} onChange={e => onChange({ vpn_monthly_cost: e.target.value ? Number(e.target.value) : null })} placeholder="15" />
                        </div>
                    </div>
                </div>
            )}
            {data.vpn_mode !== 'NONE' && (
                <div className="mt-4 space-y-4">
                    <textarea rows={3} className={F + ' leading-relaxed resize-none'} placeholder="VPN access notes, allowed assets, or researcher instructions"
                        value={data.vpn_notes || ''} onChange={e => onChange({ vpn_notes: e.target.value })} />
                    <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/8 rounded-2xl gap-4">
                        <div>
                            <div className="text-sm font-semibold text-white">Require VPN for report submission</div>
                            <div className="text-xs text-gray-500 mt-0.5 leading-relaxed">Researchers need a VPN session within the last 24 hours</div>
                        </div>
                        <Toggle checked={!!data.vpn_required_for_submission} onChange={v => onChange({ vpn_required_for_submission: v })} labelOn="On" labelOff="Off" />
                    </div>
                </div>
            )}
        </div>
    );
}

/* ── Step indicator ──────────────────────────────────────────── */
function StepIndicator({ current }) {
    return (
        <div className="flex items-center mb-16 max-w-4xl mx-auto w-full px-2 sm:px-6">
            {STEPS.map(({ label, icon: Icon }, i) => (
                <div key={i} className={`flex items-center ${i < STEPS.length - 1 ? 'flex-1' : ''}`}>
                    <div className="relative flex flex-col items-center">
                        {/* Icon box */}
                        <div className={`h-12 w-12 sm:h-14 sm:w-14 rounded-[20px] flex items-center justify-center transition-all duration-500 border relative z-10 ${
                            i < current  ? 'bg-indigo-500 border-indigo-400 text-white shadow-[0_0_24px_rgba(99,102,241,0.4)] scale-100'
                            : i === current ? 'bg-indigo-500/10 border-indigo-500/50 text-indigo-300 shadow-[0_0_16px_rgba(99,102,241,0.2)] scale-110'
                            : 'bg-white/[0.02] border-white/5 text-gray-500 scale-100'
                        }`}>
                            {i < current ? <Check size={18} strokeWidth={2.5} /> : <Icon size={18} strokeWidth={1.5} />}
                        </div>
                        {/* Absolute label */}
                        <span className={`absolute -bottom-8 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] whitespace-nowrap transition-colors duration-500 ${
                            i === current ? 'text-indigo-300' : i < current ? 'text-indigo-400' : 'text-gray-600'
                        }`}>
                            {label}
                        </span>
                    </div>

                    {/* Connecting line */}
                    {i < STEPS.length - 1 && (
                        <div className="flex-1 mx-2 sm:mx-4 h-[2px] relative overflow-hidden bg-white/5 rounded-full">
                            <div className={`absolute inset-y-0 left-0 bg-indigo-500 transition-all duration-700 ease-in-out ${
                                i < current ? 'w-full' : 'w-0'
                            }`} />
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

/* ── Navigation buttons ──────────────────────────────────────── */
function NavButtons({ onBack, onNext, nextLabel = 'Next', loading, hideBack }) {
    return (
        <div className="flex justify-between pt-6 mt-6 border-t border-white/5">
            {!hideBack
                ? <button type="button" onClick={onBack} className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl text-sm font-semibold uppercase tracking-widest transition-all">
                    <ChevronLeft size={14} /> Back
                  </button>
                : <div />}
            <button type="button" onClick={onNext} disabled={loading}
                className="flex items-center gap-2 px-8 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-sm font-semibold uppercase tracking-widest shadow-lg shadow-indigo-600/20 transition-all group">
                {loading ? <Loader2 className="animate-spin h-4 w-4" /> : <>{nextLabel} <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" /></>}
            </button>
        </div>
    );
}

/* ════════════════════════════════════════════════════════════════
   STEP 1 — BASICS
════════════════════════════════════════════════════════════════ */
function TagInput({ tags, onChange }) {
    const [input, setInput] = useState('');
    const inputRef = useRef(null);

    const addTag = (raw) => {
        const tag = raw.trim().toLowerCase().replace(/[^a-z0-9-_.]/g, '');
        if (tag && !tags.includes(tag) && tags.length < 10) {
            onChange([...tags, tag]);
        }
        setInput('');
    };

    const handleKey = (e) => {
        if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(input); }
        if (e.key === 'Backspace' && !input && tags.length > 0) onChange(tags.slice(0, -1));
    };

    return (
        <div
            className="flex flex-wrap gap-2 min-h-[48px] bg-black/50 border border-white/10 rounded-2xl px-4 py-2.5 cursor-text focus-within:border-indigo-500/60 transition-all font-sans"
            onClick={() => inputRef.current?.focus()}
        >
            {tags.map((t, i) => (
                <span key={i} className="flex items-center gap-1.5 bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-widest px-2.5 py-1 rounded-lg">
                    <Tag size={9} />{t}
                    <button type="button" onClick={() => onChange(tags.filter((_, idx) => idx !== i))} className="text-indigo-400/60 hover:text-red-400 transition-colors ml-0.5">
                        <X size={9} />
                    </button>
                </span>
            ))}
            <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                onBlur={() => input && addTag(input)}
                placeholder={tags.length === 0 ? 'Add keywords… (Enter or comma to add)' : ''}
                className="flex-1 min-w-[140px] bg-transparent text-sm text-white outline-none placeholder:text-gray-400 font-medium py-0.5"
            />
        </div>
    );
}

const TEMPLATE_ICONS = { WEB: Globe, MOBILE: Smartphone, API: Wifi, INFRA: Cloud, SMART_CONTRACT: Database };

function TemplateSelector({ onSelect }) {
    const { data: templates = [], isLoading } = useQuery({
        queryKey: ['programTemplates'],
        queryFn: () => programsApi.getTemplates().then(r => r.data || []),
        staleTime: Infinity,
    });

    if (isLoading) return <div className="h-20 bg-white/5 rounded-2xl animate-pulse mb-6" />;
    if (!templates.length) return null;

    return (
        <div className="mb-8 p-5 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-indigo-400 uppercase tracking-wider">Start from a template</span>
                <button type="button" onClick={() => onSelect(null)} className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors">Start from scratch</button>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
                {templates.map(tpl => {
                    const Icon = TEMPLATE_ICONS[tpl.program_type] || Globe;
                    return (
                        <button key={tpl.id} type="button" onClick={() => onSelect(tpl)}
                            className="shrink-0 flex flex-col items-center gap-2 p-4 bg-white/[0.03] hover:bg-indigo-500/10 border border-white/5 hover:border-indigo-500/30 rounded-xl transition-all min-w-[90px]">
                            <Icon size={20} className="text-indigo-400" />
                            <span className="text-xs font-medium text-white text-center leading-tight">{tpl.name}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function StepBasics({ data, onChange, onNext }) {
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const handleNext = async () => {
        const result = basicsSchema.safeParse(data);
        if (!result.success) {
            const formatted = {};
            result.error.errors.forEach(e => { formatted[e.path[0]] = e.message; });
            setErrors(formatted);
            toast.error('Please fix the errors before continuing');
            return;
        }
        
        setErrors({});
        setLoading(true);
        try {
            const payload = {
                title: data.title,
                description: data.description,
                program_type: data.program_type,
                tags: data.tags || [],
                visibility: data.visibility,
                ...(data.start_date && { start_date: data.start_date }),
                ...(data.end_date   && { end_date:   data.end_date   }),
            };
            const res = await programsApi.create(payload);
            onNext(res.data.program_id);
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to create program');
        } finally { setLoading(false); }
    };

    const update = (patch) => {
        onChange(patch);
        const key = Object.keys(patch)[0];
        if (errors[key]) setErrors(prev => ({ ...prev, [key]: null }));
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start reveal-up">
            {/* ── Left: form ── */}
            <div className={`${CARD} lg:col-span-7`}>

                <TemplateSelector onSelect={tpl => {
                    if (tpl) {
                        onChange({
                            title: data.title || tpl.name,
                            description: data.description || tpl.description || '',
                            program_type: tpl.program_type || data.program_type,
                        });
                    }
                }} />

                {/* section header */}
                <div className="flex items-center gap-3 mb-5 relative z-10">
                    <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/25 text-indigo-400 text-xs font-semibold">
                        01
                    </div>
                    <h3 className="text-sm font-semibold text-white">Basic Information</h3>
                </div>

                <div className="space-y-7 relative z-10">
                    {/* Program Type */}
                    <div>
                        <label className={LBL}>Program Type</label>
                        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6 gap-2 mt-1">
                            {PROGRAM_TYPES.map(({ v, label, icon: Icon }) => (
                                <button key={v} type="button" onClick={() => update({ program_type: v })}
                                    className={`flex flex-col items-center gap-2 py-3.5 px-2 rounded-2xl border text-center transition-all duration-200 ${
                                        data.program_type === v
                                            ? 'border-indigo-500/50 bg-indigo-500/12 text-indigo-300 shadow-[0_0_24px_rgba(99,102,241,0.12)]'
                                            : 'border-white/6 bg-white/[0.018] text-gray-500 hover:border-indigo-500/25 hover:bg-indigo-500/5 hover:text-indigo-400'
                                    }`}>
                                    <Icon size={18} />
                                    <span className="text-[10px] font-bold uppercase tracking-widest leading-tight">{label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Title */}
                    <div>
                        <label className={LBL}>Program Title <span className="text-red-400">*</span></label>
                        <input
                            className={`${F} ${errors.title ? 'border-red-500/50 focus:border-red-500' : ''}`}
                            placeholder="e.g. Main Web Application Bug Bounty Program"
                            value={data.title}
                            onChange={e => update({ title: e.target.value })}
                        />
                        {errors.title && <p className="mt-1.5 text-xs text-red-400 ml-1">{errors.title}</p>}
                    </div>

                    {/* Description */}
                    <div>
                        <label className={LBL}>Description <span className="text-red-400">*</span></label>
                        <textarea rows={5} className={`${F} leading-relaxed resize-none ${errors.description ? 'border-red-500/50 focus:border-red-500' : ''}`}
                            placeholder={"Describe the program goals, what you want researchers to find.\n\nExample:\n- Focus on authentication and data exposure\n- PoC required for all findings"}
                            value={data.description}
                            onChange={e => update({ description: e.target.value })}
                        />
                        {errors.description && <p className="mt-1.5 text-xs text-red-400 ml-1">{errors.description}</p>}
                    </div>

                    {/* Tags */}
                    <div>
                        <label className={LBL}>Tags / Keywords <span className="text-gray-500 normal-case tracking-normal font-medium text-xs">— optional</span></label>
                        <TagInput tags={data.tags || []} onChange={v => update({ tags: v })} />
                    </div>

                    {/* Visibility + Duration */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Visibility */}
                        <div className="space-y-3">
                            <label className={LBL}>Visibility</label>
                            <div className="grid grid-cols-2 gap-2.5">
                                {[
                                    { v: 'PUBLIC',  icon: Globe, title: 'Public',  desc: 'Open to all' },
                                    { v: 'PRIVATE', icon: Lock,  title: 'Private', desc: 'Invite only' },
                                ].map(({ v, icon: Icon, title, desc }) => (
                                    <button key={v} type="button" onClick={() => update({ visibility: v })}
                                        className={`flex flex-col items-center gap-1.5 py-4 px-3 rounded-[20px] border transition-all duration-300 ${
                                            data.visibility === v
                                                ? 'border-indigo-500/55 bg-indigo-500/10 text-indigo-300 shadow-[0_0_24px_rgba(99,102,241,0.1)]'
                                                : 'border-white/8 bg-white/[0.02] text-gray-500 hover:border-white/15 hover:bg-white/[0.04]'
                                        }`}>
                                        <Icon size={16} />
                                        <span className="text-[11px] font-bold uppercase tracking-widest">{title}</span>
                                        <span className={`text-[9px] uppercase tracking-widest font-semibold ${data.visibility === v ? 'text-indigo-400/70' : 'text-gray-700'}`}>{desc}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Duration */}
                        <div className="space-y-2.5">
                            <label className={LBL}>Duration <span className="text-gray-500 lowercase tracking-normal font-medium opacity-60">— optional</span></label>
                            <PremiumDatePicker
                                label="Start Date"
                                value={data.start_date}
                                onChange={v => update({ start_date: v })}
                                placeholder="Begins immediately"
                            />
                            <PremiumDatePicker
                                label="End Date"
                                value={data.end_date}
                                onChange={v => update({ end_date: v })}
                                placeholder="No expiry"
                                minDate={data.start_date || new Date()}
                            />
                            <div className="flex items-center gap-2 pt-0.5">
                                <Calendar size={11} className="text-indigo-400/35 shrink-0" />
                                <p className="text-[10px] font-bold text-gray-700 uppercase tracking-widest">Leave end date blank for an ongoing program</p>
                            </div>
                            {errors.end_date && <p className="text-xs text-red-400">{errors.end_date}</p>}
                        </div>
                    </div>
                </div>

                <div className="relative z-10">
                    <NavButtons hideBack onNext={handleNext} loading={loading} />
                </div>
            </div>

            {/* ── Right: Discovery Preview ── */}
            <div className="lg:col-span-5 sticky top-8 space-y-5">
                {/* Header */}
                <div className="flex items-center gap-3 px-1">
                    <div className="w-9 h-9 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
                        <ShieldCheck size={17} />
                    </div>
                    <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-[0.18em] leading-none">Discovery Preview</h4>
                        <p className="text-[10px] font-semibold text-indigo-400/50 uppercase tracking-widest mt-1">How researchers will see your program</p>
                    </div>
                </div>

                {/* Mock program card */}
                <div className="relative rounded-[28px] overflow-hidden border border-white/8 bg-gradient-to-b from-[#12131a] to-[#0d0e14] shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
                    {/* top gradient bar */}
                    <div className="h-1 w-full bg-gradient-to-r from-indigo-600 via-violet-500 to-indigo-400" />

                    {/* card glow */}
                    <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-600/8 blur-[60px] rounded-full pointer-events-none" />

                    <div className="p-6 space-y-5">
                        {/* Type icon + status */}
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-600/10">
                                    {(() => {
                                        const TypeIcon = PROGRAM_TYPES.find(t => t.v === data.program_type)?.icon || Globe;
                                        return <TypeIcon size={20} />;
                                    })()}
                                </div>
                                <div>
                                    <div className="text-[10px] font-bold text-indigo-400/60 uppercase tracking-widest">
                                        {PROGRAM_TYPES.find(t => t.v === data.program_type)?.label || 'Web Application'}
                                    </div>
                                    <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-widest mt-0.5">
                                        {data.visibility === 'PRIVATE' ? '🔒 Private' : '🌐 Public'}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Active</span>
                            </div>
                        </div>

                        {/* Title + Description */}
                        <div>
                            <h5 className={`font-bold tracking-tight line-clamp-1 ${data.title ? 'text-white text-sm' : 'text-gray-700 text-sm'}`}>
                                {data.title || 'Your Program Title'}
                            </h5>
                            <p className="text-gray-500 text-xs mt-2 line-clamp-3 leading-relaxed font-medium">
                                {data.description || 'Provide a compelling description of your program goals and scope to attract top security researchers.'}
                            </p>
                        </div>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1.5">
                            {(data.tags?.length > 0 ? data.tags : ['security', 'web']).map((t, i) => (
                                <span key={i} className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg border ${
                                    data.tags?.length > 0
                                        ? 'text-indigo-400 bg-indigo-500/8 border-indigo-500/15'
                                        : 'text-gray-700 bg-white/3 border-white/5'
                                }`}>
                                    #{t}
                                </span>
                            ))}
                        </div>

                        {/* Stats row */}
                        <div className="grid grid-cols-3 gap-2 pt-1">
                            {[
                                { label: 'Scope', value: '—' },
                                { label: 'Researchers', value: '—' },
                                { label: 'Reports', value: '—' },
                            ].map(({ label, value }) => (
                                <div key={label} className="text-center py-2 rounded-xl bg-white/[0.025] border border-white/5">
                                    <div className="text-sm font-bold text-gray-600">{value}</div>
                                    <div className="text-xs font-semibold text-gray-700 uppercase tracking-wider mt-0.5">{label}</div>
                                </div>
                            ))}
                        </div>

                        {/* Reward range + CTA */}
                        <div className="flex items-center justify-between pt-4 border-t border-white/5">
                            <div className="flex flex-col">
                                <span className="text-xs font-semibold text-gray-600 uppercase tracking-widest">Reward Range</span>
                                <span className="text-xs font-semibold text-white uppercase mt-0.5">Up to 0 EGP</span>
                            </div>
                            <button type="button" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-indigo-600/20">
                                View Details
                            </button>
                        </div>
                    </div>
                </div>

                {/* Tips */}
                <div className="space-y-2.5 px-1">
                    {[
                        'A clear title and concise description help researchers understand your security posture quickly.',
                        'Private programs are only visible to researchers you explicitly invite from the dashboard.',
                        'Adding relevant tags helps researchers discover your program through search and filters.',
                    ].map((tip, i) => (
                        <div key={i} className="flex items-start gap-3">
                            <div className="w-1 h-1 rounded-full bg-indigo-500 mt-2 shrink-0 shadow-[0_0_6px_rgba(99,102,241,0.8)]" />
                            <p className="text-[11px] text-gray-500 font-medium leading-relaxed">{tip}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* ════════════════════════════════════════════════════════════════
   STEP 2 — SCOPE
════════════════════════════════════════════════════════════════ */
function StepScope({ programId, scopes, onScopesChange, onNext, onBack }) {
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(scopes.length === 0);
    const [editingIndex, setEditingIndex] = useState(null);
    const [form, setForm] = useState({ asset_identifier: '', asset_type: 'URL', instruction_notes: '', is_in_scope: true });

    const saveScope = () => {
        if (!form.asset_identifier.trim()) return;
        
        if (editingIndex !== null) {
            const updated = [...scopes];
            updated[editingIndex] = { ...form, _local: true };
            onScopesChange(updated);
            setEditingIndex(null);
        } else {
            onScopesChange([...scopes, { ...form, _local: true }]);
        }
        
        setForm({ asset_identifier: '', asset_type: 'URL', instruction_notes: '', is_in_scope: true });
        setShowForm(false);
    };

    const startEdit = (i) => {
        setForm(scopes[i]);
        setEditingIndex(i);
        setShowForm(true);
    };

    const removeLocal = (i) => {
        onScopesChange(scopes.filter((_, idx) => idx !== i));
        if (editingIndex === i) {
            setEditingIndex(null);
            setForm({ asset_identifier: '', asset_type: 'URL', instruction_notes: '', is_in_scope: true });
        }
    };

    const handleNext = async () => {
        if (scopes.length === 0) { onNext(); return; }
        setSaving(true);
        try {
            // First, clear existing scope if we're resuming? Actually UI only allows adding for now.
            // In a real app we might want to sync.
            for (const s of scopes) {
                await programsApi.addScope(programId, {
                    asset_identifier: s.asset_identifier,
                    asset_type: s.asset_type || 'URL',
                    instruction_notes: s.instruction_notes || null,
                    is_in_scope: s.is_in_scope,
                });
            }
            localStorage.removeItem('cypher_create_program_draft');
            onNext();
        } catch (e) {
            toast.error('Failed to save scope — please try again');
        } finally { setSaving(false); }
    };

    const inScope  = scopes.filter(s => s.is_in_scope);
    const outScope = scopes.filter(s => !s.is_in_scope);

    return (
        <div className={CARD + ' min-h-[480px] flex flex-col reveal-up'}>
            <div className="mb-5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <span className="text-emerald-400">02</span> Scope Definition
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                    Define exactly what researchers are authorized to test
                </p>
            </div>

            <div className="flex-1 space-y-3 relative z-10">
                {/* In-scope list */}
                {inScope.length > 0 && (
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-emerald-500 uppercase tracking-widest px-1">In Scope ({inScope.length})</div>
                        {inScope.map((s, i) => {
                            const realIdx = scopes.indexOf(s);
                            const TypeIcon = ASSET_TYPES.find(a => a.v === s.asset_type)?.icon ?? Globe;
                            return (
                                <div key={i} className="group/item flex items-center gap-4 p-4 bg-emerald-500/5 border border-emerald-500/10 hover:border-emerald-500/30 rounded-[20px] transition-all duration-300">
                                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 group-hover/item:scale-110 transition-transform">
                                        <TypeIcon size={16} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-mono font-bold text-white truncate tracking-tight">{s.asset_identifier}</div>
                                        {s.instruction_notes && (
                                            <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest truncate mt-1 flex items-center gap-1.5">
                                                <div className="w-1 h-1 rounded-full bg-emerald-500/40" />
                                                {s.instruction_notes}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg uppercase tracking-widest shrink-0">
                                        {ASSET_TYPES.find(a => a.v === s.asset_type)?.label ?? s.asset_type}
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0 opacity-40 group-hover/item:opacity-100 transition-opacity">
                                        <button type="button" onClick={() => startEdit(realIdx)} className="p-2 text-gray-400 hover:text-indigo-400 hover:bg-white/5 rounded-xl transition-all">
                                            <Edit2 size={14} />
                                        </button>
                                        <button type="button" onClick={() => removeLocal(realIdx)} className="p-2 text-gray-400 hover:text-red-400 hover:bg-white/5 rounded-xl transition-all">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Out-of-scope list */}
                {outScope.length > 0 && (
                    <div className="space-y-2">
                        <div className="text-xs font-semibold text-red-500 uppercase tracking-widest px-1">Out of Scope ({outScope.length})</div>
                        {outScope.map((s, i) => {
                            const realIdx = scopes.indexOf(s);
                            return (
                                <div key={i} className="group/item flex items-center gap-4 p-4 bg-red-500/5 border border-red-500/10 hover:border-red-500/30 rounded-[20px] transition-all duration-300">
                                    <div className="w-10 h-10 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 shrink-0 group-hover/item:scale-110 transition-transform">
                                        <X size={16} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-mono font-bold text-white truncate tracking-tight">{s.asset_identifier}</div>
                                        {s.instruction_notes && (
                                            <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest truncate mt-1 flex items-center gap-1.5">
                                                <div className="w-1 h-1 rounded-full bg-red-500/40" />
                                                {s.instruction_notes}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0 opacity-40 group-hover/item:opacity-100 transition-opacity">
                                        <button type="button" onClick={() => startEdit(realIdx)} className="p-2 text-gray-400 hover:text-indigo-400 hover:bg-white/5 rounded-xl transition-all">
                                            <Edit2 size={14} />
                                        </button>
                                        <button type="button" onClick={() => removeLocal(realIdx)} className="p-2 text-gray-400 hover:text-red-400 hover:bg-white/5 rounded-xl transition-all">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Add form */}
                {showForm ? (
                    <div className="rounded-[24px] border border-indigo-500/20 bg-indigo-500/5 p-5 space-y-4">
                        {/* Asset type */}
                        <div>
                            <label className={LBL}>Asset Type</label>
                            <PremiumDropdown 
                                options={ASSET_TYPES.map(a => ({ value: a.v, label: a.label }))}
                                value={form.asset_type}
                                onChange={v => setForm(f => ({ ...f, asset_type: v }))}
                            />
                        </div>

                        {/* Identifier */}
                        <div>
                            <label className={LBL}>Asset Identifier</label>
                            <input className={F} value={form.asset_identifier}
                                onChange={e => setForm(f => ({ ...f, asset_identifier: e.target.value }))}
                                placeholder={
                                    form.asset_type === 'WILDCARD' ? '*.example.com' :
                                    form.asset_type === 'IP'       ? '10.0.0.0/24' :
                                    form.asset_type === 'API'      ? 'https://api.example.com/v2' :
                                    form.asset_type === 'MOBILE'   ? 'com.example.app (iOS & Android)' :
                                    'https://app.example.com'
                                }
                                onKeyDown={e => e.key === 'Enter' && saveScope()}
                            />
                        </div>

                        {/* Notes */}
                        <div>
                            <label className={LBL}>Testing Notes / Limitations (optional)</label>
                            <input className={F} value={form.instruction_notes}
                                onChange={e => setForm(f => ({ ...f, instruction_notes: e.target.value }))}
                                placeholder="e.g. Exclude /api/admin, rate limit to 10 req/s, no automated fuzzing" />
                        </div>

                        {/* In/Out scope toggle */}
                        <div className="flex items-center justify-between pt-1">
                            <Toggle checked={form.is_in_scope} onChange={v => setForm(f => ({ ...f, is_in_scope: v }))}
                                labelOn="In Scope" labelOff="Out of Scope" />
                            <div className="flex gap-2">
                                <button type="button" onClick={() => { setShowForm(false); setEditingIndex(null); }} className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-xl text-xs font-semibold uppercase tracking-widest transition-all">
                                    Cancel
                                </button>
                                <button type="button" onClick={saveScope}
                                    disabled={!form.asset_identifier.trim()}
                                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold uppercase tracking-widest transition-all">
                                    {editingIndex !== null ? 'Update' : 'Add'}
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <button type="button" onClick={() => setShowForm(true)}
                        className="flex items-center gap-2 px-5 py-3 bg-white/[0.03] border border-dashed border-white/10 rounded-2xl text-sm font-semibold text-gray-400 hover:text-indigo-400 hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all">
                        <Plus size={14} /> Add Scope Target
                    </button>
                )}

                {scopes.length === 0 && !showForm && (
                    <div className="py-4 px-5 bg-amber-500/5 border border-amber-500/15 rounded-2xl flex items-start gap-3">
                        <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                        <p className="text-xs font-semibold text-amber-400/80 uppercase tracking-widest leading-relaxed">
                            No scope defined yet — researchers need to know what they're authorized to test. You can skip this step and add scope later from the program settings.
                        </p>
                    </div>
                )}
            </div>

            <NavButtons onBack={onBack} onNext={handleNext} loading={saving}
                nextLabel={saving ? 'Saving…' : scopes.length === 0 ? 'Skip' : `Save ${scopes.length} Target${scopes.length > 1 ? 's' : ''}`} />
        </div>
    );
}

/* ════════════════════════════════════════════════════════════════
   STEP 3 — BOUNTY
════════════════════════════════════════════════════════════════ */
const TIERS = [
    { key: 'low',      label: 'Low',      color: 'text-sky-400',    border: 'border-sky-500/20',    bg: 'bg-sky-500/5'    },
    { key: 'medium',   label: 'Medium',   color: 'text-amber-400',  border: 'border-amber-500/20',  bg: 'bg-amber-500/5'  },
    { key: 'high',     label: 'High',     color: 'text-orange-400', border: 'border-orange-500/20', bg: 'bg-orange-500/5' },
    { key: 'critical', label: 'Critical', color: 'text-red-400',    border: 'border-red-500/20',    bg: 'bg-red-500/5'    },
];


function StepBounty({ programId, data, onChange, onNext, onBack }) {
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const autoRange = () => {
        const max = Number(data.critical_max);
        if (max > 0) onChange({ reward_range: `Up to ${formatMoney(max)} per vulnerability` });
    };

    const applyPreset = (k) => {
        const p = BOUNTY_PRESETS[k];
        if (!p) return;
        onChange({
            low_min: p.low_min, low_max: p.low_max,
            medium_min: p.medium_min, medium_max: p.medium_max,
            high_min: p.high_min, high_max: p.high_max,
            critical_min: p.critical_min, critical_max: p.critical_max,
        });
        setErrors({});
    };

    const handleNext = async () => {
        const bountyData = {
            low_min: Number(data.low_min), low_max: Number(data.low_max),
            medium_min: Number(data.medium_min), medium_max: Number(data.medium_max),
            high_min: Number(data.high_min), high_max: Number(data.high_max),
            critical_min: Number(data.critical_min), critical_max: Number(data.critical_max),
        };

        const result = bountySchema.safeParse(bountyData);
        if (!result.success) {
            const formatted = {};
            result.error.errors.forEach(e => { 
                const path = e.path[0];
                formatted[path] = e.message; 
            });
            setErrors(formatted);
            toast.error('Please ensure bounty ranges are valid and logical');
            return;
        }

        setLoading(true);
        try {
            await programsApi.update(programId, {
                reward_config: {
                    low_bounty_min: bountyData.low_min,      low_bounty_max: bountyData.low_max,
                    medium_bounty_min: bountyData.medium_min, medium_bounty_max: bountyData.medium_max,
                    high_bounty_min: bountyData.high_min,    high_bounty_max: bountyData.high_max,
                    critical_bounty_min: bountyData.critical_min, critical_bounty_max: bountyData.critical_max,
                },
                setting: { reward_range: data.reward_range },
            });
            onNext();
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save bounty config');
        } finally { setLoading(false); }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start reveal-up">
            {/* Left: Configuration */}
            <div className={`${CARD} lg:col-span-7`}>
                
                <div className="mb-5 relative z-10">
                    <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                        <span className="text-amber-400">03</span> Bounty Configuration
                    </h3>
                    <p className="text-xs text-gray-500 leading-relaxed">Set reward ranges per severity level (EGP)</p>
                </div>

                <div className="space-y-6 relative z-10">
                    {/* Presets */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {Object.entries(BOUNTY_PRESETS).map(([k, { label, sub, hoverBorder, hoverBg }]) => (
                            <button key={k} type="button" onClick={() => applyPreset(k)}
                                className={`py-3 px-4 rounded-2xl border border-white/8 bg-white/[0.02] ${hoverBorder} ${hoverBg} transition-all text-center`}>
                                <div className="text-xs font-semibold text-white uppercase tracking-widest">{label}</div>
                                <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mt-0.5">{sub}</div>
                            </button>
                        ))}
                    </div>

                    {/* Ranges */}
                    <div className="space-y-3">
                        {TIERS.map(({ key, label, color, bg, border }) => (
                            <div key={key} className={`p-4 rounded-[20px] border ${border} ${bg} transition-all`}>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-1.5 h-1.5 rounded-full bg-current ${color}`} />
                                        <span className={`text-xs font-semibold uppercase tracking-widest ${color}`}>{label}</span>
                                    </div>
                                    {errors[key + '_max'] && <span className="text-xs text-red-400">{errors[key + '_max']}</span>}
                                </div>
                                
                                <div className="flex-1 flex flex-col gap-1">
                                    <div className="flex items-center gap-3">
                                        <div className="relative flex-1">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-semibold">EGP</span>
                                            <input type="number" min="0" className={F + ' pl-12'} placeholder="Min"
                                                value={data[`${key}_min`]} onChange={e => { onChange({ [`${key}_min`]: e.target.value }); setErrors({}); }} />
                                        </div>
                                        <span className="text-gray-500 font-semibold shrink-0">—</span>
                                        <div className="relative flex-1">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-semibold">EGP</span>
                                            <input type="number" min="0" className={F + ' pl-12'} placeholder="Max"
                                                value={data[`${key}_max`]} onChange={e => { onChange({ [`${key}_max`]: e.target.value }); setErrors({}); }} onBlur={autoRange} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Listing summary */}
                    <div>
                        <label className={LBL}>Public Listing Text</label>
                        <div className="flex gap-3">
                            <input className={F + ' flex-1'} placeholder="e.g. Up to 250,000 EGP per vulnerability"
                                value={data.reward_range} onChange={e => onChange({ reward_range: e.target.value })} />
                            {!data.reward_range && (Number(data.critical_max) > 0) && (
                                <button type="button" onClick={autoRange}
                                    className="px-4 py-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold uppercase tracking-widest rounded-xl hover:bg-amber-500/20 transition-all">
                                    Auto
                                </button>
                            )}
                        </div>
                        <p className="mt-1.5 text-xs text-gray-500">Click Auto to generate from the critical max amount</p>
                    </div>
                </div>

                <div className="relative z-10">
                    <NavButtons onBack={onBack} onNext={handleNext} loading={loading} />
                </div>
            </div>

            {/* Right: Structure Preview */}
            <div className="lg:col-span-5 sticky top-8">
                <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/10 backdrop-blur-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-2xl bg-amber-600 flex items-center justify-center text-white shadow-lg shadow-amber-600/20">
                            <TrendingUp size={20} />
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-white leading-none">Reward Preview</h4>
                            <p className="text-xs text-gray-500 mt-1">Summary of your financial commitment</p>
                        </div>
                    </div>

                    <div className="p-5 bg-[#0f1011] border border-white/5 rounded-[24px] space-y-4 shadow-2xl">
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Reward Distribution</div>
                        <div className="space-y-4">
                            {TIERS.map(({ key, label, color }) => {
                                const max = Number(data[`${key}_max`]) || 0;
                                const totalMaxVal = TIERS.reduce((acc, t) => acc + (Number(data[`${t.key}_max`]) || 0), 0);
                                const pct = totalMaxVal ? (max / totalMaxVal) * 100 : 0;
                                return (
                                    <div key={key} className="space-y-1.5">
                                        <div className="flex justify-between items-center px-1">
                                            <span className={`text-xs font-semibold uppercase tracking-widest ${color}`}>{label}</span>
                                            <span className="text-xs font-mono font-semibold text-white tracking-tighter">
                                                {max > 0 ? formatMoney(max) : '—'}
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden flex">
                                            <div className={`h-full opacity-40 transition-all duration-500 ${color.replace('text', 'bg')}`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        
                        <div className="pt-4 border-t border-white/5 flex justify-between items-end">
                            <div>
                                <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest mb-1">Total Exposure</div>
                                <div className="text-xl font-semibold text-white tracking-tight">
                                    {formatMoney(Number(data.critical_max || 0))}
                                    <span className="text-xs text-gray-500 font-medium ml-1">Max/Bug</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 space-y-3">
                        <div className="flex items-start gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
                            <p className="text-xs text-gray-400 font-medium leading-relaxed">Competitive bounties attract higher-quality researchers and more critical findings.</p>
                        </div>
                        <div className="flex items-start gap-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
                            <p className="text-xs text-gray-400 font-medium leading-relaxed">You only pay for valid, non-duplicate reports that meet your scope requirements.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ════════════════════════════════════════════════════════════════
   STEP 4 — SETTINGS
════════════════════════════════════════════════════════════════ */
function StepSettings({ programId, bountyData, data, onChange, onNext, onBack }) {
    const [loading, setLoading] = useState(false);

    const handleNext = async () => {
        setLoading(true);
        try {
            await programsApi.update(programId, {
                setting: {
                    reward_range: bountyData.reward_range,
                    disclosure_policy: data.disclosure_policy,
                    testing_limitation: data.testing_limitation,
                    allow_duplicates: data.allow_duplicates,
                    allow_public_disclosure: data.allow_public_disclosure,
                    max_submissions_per_researcher: data.max_submissions ? Number(data.max_submissions) : undefined,
                    safe_harbor: data.safe_harbor,
                    sla_initial_response_days: data.sla_initial_response_days || null,
                    sla_resolution_days: data.sla_resolution_days || null,
                },
                vpn_mode: data.vpn_mode || 'NONE',
                vpn_enabled: (data.vpn_mode || 'NONE') !== 'NONE',
                vpn_required_for_submission: !!data.vpn_required_for_submission,
                vpn_monthly_cost: data.vpn_monthly_cost || null,
                vpn_session_limit: data.vpn_session_limit || null,
                vpn_notes: data.vpn_notes || null,
            });
            onNext();
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save settings');
        } finally { setLoading(false); }
    };

    return (
        <div className={CARD}>
            <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                <span className="text-violet-400">04</span> Program Settings
            </h3>
            <p className="text-xs text-gray-500 mb-5">Dates were set in Step 1 — configure policies and rules here.</p>

            <div className="space-y-6 relative z-10">
                {/* Policies */}
                <div>
                    <label className={LBL}>Submission Policies</label>
                    <div className="space-y-3">
                        {[
                            { key: 'allow_duplicates',        label: 'Accept Duplicate Reports',  sub: 'Allow researchers to submit reports for already-known issues' },
                            { key: 'allow_public_disclosure', label: 'Allow Public Disclosure',    sub: 'Researchers may publish findings after remediation confirmation' },
                            { key: 'safe_harbor',             label: 'Safe Harbor Guarantee',     sub: 'Legal protection for researchers acting in good faith within scope' },
                        ].map(({ key, label, sub }) => (
                            <div key={key} className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/8 rounded-2xl gap-4 hover:border-white/15 transition-colors">
                                <div>
                                    <div className="text-sm font-semibold text-white">{label}</div>
                                    <div className="text-xs text-gray-500 mt-0.5 leading-relaxed">{sub}</div>
                                </div>
                                <Toggle checked={!!data[key]} onChange={v => onChange({ [key]: v })} labelOn="On" labelOff="Off" />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Max submissions per researcher */}
                <div>
                    <label className={LBL}>Max Submissions per Researcher <span className="text-gray-500 normal-case tracking-normal font-medium text-xs">— optional</span></label>
                    <input type="number" min="1" max="1000" className={F} placeholder="e.g. 50 (leave blank for unlimited)"
                        value={data.max_submissions || ''} onChange={e => onChange({ max_submissions: e.target.value })} />
                </div>

                {/* Disclosure policy */}
                <div>
                    <label className={LBL}>Disclosure Policy</label>
                    <textarea rows={4} className={F + ' leading-relaxed resize-none'}
                        placeholder={"Specify when and how researchers may disclose vulnerabilities publicly.\n\nExample: Researchers may disclose findings 90 days after the issue has been remediated and confirmed by our security team, provided that no customer data is revealed in the disclosure."}
                        value={data.disclosure_policy} onChange={e => onChange({ disclosure_policy: e.target.value })} />
                </div>

                {/* Testing limitations */}
                <div>
                    <label className={LBL}>Testing Limitations & Safe Harbor Details</label>
                    <textarea rows={5} className={F + ' leading-relaxed resize-none'}
                        placeholder={"Outline what is prohibited during testing.\n\nExample:\n- No automated scanning or stress testing\n- No accessing, modifying, or exfiltrating real user data\n- No denial-of-service attacks\n- Testing must be limited to your own test accounts\n- Coordinated disclosure only — do not sell or share findings before remediation"}
                        value={data.testing_limitation} onChange={e => onChange({ testing_limitation: e.target.value })} />
                </div>

                {/* SLA commitments */}
                <div>
                    <label className={LBL}>SLA Commitments (optional)</label>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs text-gray-500 mb-1.5">Initial Response (days)</label>
                            <input type="number" min="1" max="90" className={F}
                                placeholder="e.g. 3"
                                value={data.sla_initial_response_days || ''}
                                onChange={e => onChange({ sla_initial_response_days: e.target.value ? Number(e.target.value) : null })} />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 mb-1.5">Resolution Target (days)</label>
                            <input type="number" min="1" max="365" className={F}
                                placeholder="e.g. 30"
                                value={data.sla_resolution_days || ''}
                                onChange={e => onChange({ sla_resolution_days: e.target.value ? Number(e.target.value) : null })} />
                        </div>
                    </div>
                    <p className="text-xs text-zinc-600 mt-2">Publicly visible commitment to researchers on response times.</p>
                </div>
                <VPNSettings data={data} onChange={onChange} />
            </div>

            <NavButtons onBack={onBack} onNext={handleNext} loading={loading} nextLabel="Review" />
        </div>
    );
}

/* ════════════════════════════════════════════════════════════════
   STEP 5 — REVIEW & PUBLISH
════════════════════════════════════════════════════════════════ */
function ReviewRow({ label, value, mono }) {
    if (!value) return null;
    return (
        <div className="flex justify-between py-3 border-b border-white/5 last:border-0 gap-6 items-start">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest shrink-0 mt-0.5">{label}</span>
            <span className={`text-sm text-gray-200 text-right max-w-xs ${mono ? 'font-mono' : 'font-medium'}`}>{value}</span>
        </div>
    );
}

function StepReview({ programId, basics, bounty, settings, scopes, onBack }) {
    const [publishing, setPublishing] = useState(false);
    const navigate = useNavigate();

    const handlePublish = async () => {
        setPublishing(true);
        try {
            await programsApi.transitionStatus(programId, 'PUBLISHED');
            toast.success('Program published successfully!');
            navigate('/org/programs');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to publish');
            setPublishing(false);
        }
    };

    const inScope  = scopes.filter(s => s.is_in_scope);
    const outScope = scopes.filter(s => !s.is_in_scope);

    return (
        <div className="space-y-4 pb-10">
            <div className={CARD}>
                <h3 className="text-sm font-semibold text-white mb-5 flex items-center gap-2 pb-4 border-b border-white/5">
                    <span className="text-emerald-400">05</span> Review & Publish
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left: Program info */}
                    <div>
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Program</div>
                        <div className="space-y-0">
                            <ReviewRow label="Title"       value={basics.title} />
                            <ReviewRow label="Type"        value={basics.program_type} />
                            <ReviewRow label="Visibility"  value={basics.visibility} />
                            <ReviewRow label="Start"       value={basics.start_date || 'Immediate'} />
                            <ReviewRow label="End"         value={basics.end_date || 'No expiry'} />
                            <ReviewRow label="Duplicates"  value={settings.allow_duplicates ? 'Accepted' : 'Rejected'} />
                            <ReviewRow label="Disclosure"  value={settings.allow_public_disclosure ? 'Allowed after fix' : 'Not allowed'} />
                            <ReviewRow label="Safe Harbor" value={settings.safe_harbor ? 'Guaranteed' : 'Not specified'} />
                        </div>
                        {(basics.tags || []).length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                                {basics.tags.map((t, i) => (
                                    <span key={i} className="flex items-center gap-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-widest px-2 py-0.5 rounded">
                                        <Tag size={8} />{t}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Right: Bounty */}
                    <div>
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Bounty Ranges</div>
                        <div className="space-y-2">
                            {TIERS.map(({ key, label, color, bg, border }) => {
                                const min = Number(bounty[`${key}_min`]) || 0;
                                const max = Number(bounty[`${key}_max`]) || 0;
                                if (!max) return null;
                                return (
                                    <div key={key} className={`flex items-center justify-between px-4 py-3 ${bg} border ${border} rounded-xl`}>
                                        <span className={`text-xs font-semibold uppercase tracking-widest ${color}`}>{label}</span>
                                        <span className="text-sm font-mono font-semibold text-white">
                                            {formatMoney(min)} — {formatMoney(max)}
                                        </span>
                                    </div>
                                );
                            })}
                            {bounty.reward_range && (
                                <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-1 pt-1">
                                    Listing: "{bounty.reward_range}"
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Scope summary */}
                {scopes.length > 0 && (
                    <div className="mt-6 pt-5 border-t border-white/5">
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                            Scope — {inScope.length} in / {outScope.length} out
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {scopes.map((s, i) => {
                                const TypeIcon = ASSET_TYPES.find(a => a.v === s.asset_type)?.icon ?? Globe;
                                return (
                                    <div key={i} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border text-sm font-mono font-semibold truncate ${
                                        s.is_in_scope
                                            ? 'border-emerald-500/15 bg-emerald-500/5 text-emerald-300'
                                            : 'border-red-500/15 bg-red-500/5 text-red-400'
                                    }`}>
                                        <TypeIcon size={12} className="shrink-0" />
                                        <span className="truncate">{s.asset_identifier}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Disclosure snippet */}
                {settings.disclosure_policy && (
                    <div className="mt-5 p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Disclosure Policy</div>
                        <p className="text-sm text-gray-400 leading-relaxed line-clamp-3">{settings.disclosure_policy}</p>
                    </div>
                )}
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row justify-between gap-4 pt-2">
                <button type="button" onClick={onBack}
                    className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl text-sm font-semibold uppercase tracking-widest transition-all">
                    <ChevronLeft size={14} /> Back
                </button>
                <div className="flex gap-3">
                    <button type="button" onClick={() => { toast.success('Program saved as draft.'); navigate('/org/programs'); }}
                        className="px-8 py-3 bg-white/[0.03] border border-white/8 text-gray-400 hover:text-white rounded-xl text-sm font-semibold uppercase tracking-widest transition-all">
                        Save Draft
                    </button>
                    <button type="button" onClick={handlePublish} disabled={publishing}
                        className="flex items-center gap-2 px-10 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-sm font-semibold uppercase tracking-widest shadow-lg shadow-emerald-600/20 transition-all group">
                        {publishing
                            ? <><Loader2 className="animate-spin h-4 w-4" />Publishing…</>
                            : <><ShieldCheck size={16} className="group-hover:scale-110 transition-transform" />Publish Program</>}
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ════════════════════════════════════════════════════════════════
   MAIN WIZARD
════════════════════════════════════════════════════════════════ */
export default function CreateProgram() {
    const navigate = useNavigate();
    const { data: orgData, isLoading: orgLoading } = useQuery({
        queryKey: ['myOrg'],
        queryFn: async () => (await orgsApi.getMy()).data,
    });

    const [step, setStep] = useState(0);
    const [programId, setProgramId] = useState(null);
    const [scopes, setScopes] = useState([]);

    if (orgLoading) {
        return (
            <div className="max-w-5xl mx-auto px-4 md:px-0 space-y-6 pt-10 leading-none">
                <div className="h-10 w-48 bg-white/5 animate-pulse rounded-xl" />
                <div className="h-4 w-96 bg-white/5 animate-pulse rounded-lg" />
                <div className="h-[400px] w-full bg-white/5 animate-pulse rounded-3xl" />
            </div>
        );
    }

    if (orgData && orgData.verified_status !== 'VERIFIED') {
        return (
            <div className="max-w-md mx-auto pt-20 pb-20 text-center space-y-6 leading-none">
                <div className="w-20 h-20 bg-amber-500/10 rounded-[28px] flex items-center justify-center mx-auto border border-amber-500/20 shadow-2xl shadow-amber-500/5">
                    <Shield className="text-amber-500 w-10 h-10 animate-pulse" />
                </div>
                <h2 className="text-xl font-bold text-white uppercase tracking-wider">Verification Required</h2>
                <p className="text-sm text-gray-400 leading-relaxed font-medium max-w-xs mx-auto uppercase tracking-wide">
                    Your organization status is currently <span className="text-amber-500 font-bold uppercase">{orgData.verified_status}</span>.
                    You must be fully verified by administrators before you can create or manage programs.
                </p>
                <div className="pt-6">
                    <button
                        onClick={() => navigate('/org/dashboard')}
                        className="btn btn-primary text-xs tracking-widest font-semibold px-8 py-3.5 uppercase"
                    >
                        Go to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    const [basics, setBasics] = useState({
        title: '', description: '', visibility: 'PUBLIC', program_type: 'WEB',
        tags: [], start_date: '', end_date: '',
    });
    const [bounty, setBounty] = useState({
        reward_range: '',
        low_min: '', low_max: '', medium_min: '', medium_max: '',
        high_min: '', high_max: '', critical_min: '', critical_max: '',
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

    const [hasResumed, setHasResumed] = useState(false);

    // Persistence logic
    useEffect(() => {
        const saved = localStorage.getItem('cypher_create_program_draft');
        if (saved && !hasResumed) {
            try {
                const draft = JSON.parse(saved);
                setStep(draft.step || 0);
                setProgramId(draft.programId);
                setBasics(draft.basics);
                setScopes(draft.scopes || []);
                setBounty(draft.bounty);
                setSettings(draft.settings);
                setHasResumed(true);
                toast.info('Progress resumed from draft', { position: 'bottom-left', autoClose: 2000 });
            } catch (e) {
                console.warn('Failed to resume draft', e);
            }
        }
    }, []);

    useEffect(() => {
        if (programId) {
            const draft = { step, programId, basics, scopes, bounty, settings };
            localStorage.setItem('cypher_create_program_draft', JSON.stringify(draft));
        }
    }, [step, programId, basics, scopes, bounty, settings]);

    const merge = setter => patch => setter(p => ({ ...p, ...patch }));

    const handleClearDraft = () => {
        localStorage.removeItem('cypher_create_program_draft');
        window.location.reload();
    };

    return (
        <div className="max-w-5xl mx-auto px-4 md:px-0">
            <div className="flex justify-between items-start">
                <PageHeader
                    title="Create New Program"
                    subtitle="Your progress is auto-saved at each step — you can publish or save as draft at the end."
                    variant="premium"
                />
                {programId && (
                    <button 
                        onClick={handleClearDraft}
                        className="mt-6 flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all"
                        title="Discard draft and start over"
                    >
                        <RotateCcw size={12} /> Reset
                    </button>
                )}
            </div>

            <StepIndicator current={step} />

            {step === 0 && <StepBasics data={basics} onChange={merge(setBasics)} onNext={id => { setProgramId(id); setStep(1); }} />}
            {step === 1 && <StepScope programId={programId} scopes={scopes} onScopesChange={setScopes} onNext={() => setStep(2)} onBack={() => setStep(0)} />}
            {step === 2 && <StepBounty programId={programId} data={bounty} onChange={merge(setBounty)} onNext={() => setStep(3)} onBack={() => setStep(1)} />}
            {step === 3 && <StepSettings programId={programId} bountyData={bounty} data={settings} onChange={merge(setSettings)} onNext={() => setStep(4)} onBack={() => setStep(2)} />}
            {step === 4 && <StepReview programId={programId} basics={basics} bounty={bounty} settings={settings} scopes={scopes} onBack={() => setStep(3)} />}

        </div>
    );
}
