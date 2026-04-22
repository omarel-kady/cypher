import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, applicationsApi, programsApi } from '../../../api';
import { PageHeader, LoadingSpinner, ErrorMsg } from '../../../components/common';
import { useForm, useFieldArray, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    ShieldAlert, Plus, Trash2, Upload, Loader2, AlertCircle,
    ChevronDown, ChevronUp, FileText, Paperclip, CheckCircle2,
    X, Eye, Pencil, Search, Bug
} from 'lucide-react';
import { toast } from 'react-toastify';

/* ── Style constants ─────────────────────────────────────────── */
const F = 'w-full bg-black/50 border border-white/10 rounded-2xl px-5 py-3.5 text-sm text-white font-mono outline-none focus:border-indigo-500/60 focus:bg-black/70 transition-all placeholder:text-gray-500';
const SEL = F + ' appearance-none cursor-pointer';
const LBL = 'block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2';

/* ── Vulnerability Types from PDF ──────────────────────────────── */
const VULNERABILITY_TYPES = [
    { label: 'Server Security Misconfiguration', value: 'SERVER_MISCONFIG' },
    { label: 'Server-Side Injection (SQLi, NoSQL, Cmd, etc.)', value: 'SERVER_INJECTION' },
    { label: 'Broken Authentication & Session Management', value: 'BROKEN_AUTH' },
    { label: 'Sensitive Data Exposure', value: 'SENSITIVE_DATA' },
    { label: 'Cross-Site Scripting (XSS)', value: 'XSS' },
    { label: 'Broken Access Control (BAC)', value: 'BAC' },
    { label: 'Cross-Site Request Forgery (CSRF)', value: 'CSRF' },
    { label: 'Application-Level DoS', value: 'DOS' },
    { label: 'Unvalidated Redirects & Forwards', value: 'REDIRECTS' },
    { label: 'External Behavior', value: 'EXTERNAL_BEHAVIOR' },
    { label: 'Insufficient Security Configurability', value: 'INSUFFICIENT_CONFIG' },
    { label: 'Using Components with Known Vulnerabilities', value: 'KNOWN_VULNS' },
    { label: 'Insecure Data Storage', value: 'INSECURE_STORAGE' },
    { label: 'Lack of Binary Hardening', value: 'BINARY_HARDENING' },
    { label: 'Insecure Data Transport', value: 'INSECURE_TRANSPORT' },
    { label: 'Insecure OS / Firmware', value: 'FIRMWARE' },
    { label: 'Broken Cryptography', value: 'BROKEN_CRYPTO' },
    { label: 'Privacy Concerns', value: 'PRIVACY' },
    { label: 'Network Security Misconfiguration', value: 'NETWORK_MISCONFIG' },
    { label: 'Mobile Security Misconfiguration', value: 'MOBILE_MISCONFIG' },
    { label: 'Client-Side Injection', value: 'CLIENT_INJECTION' },
    { label: 'Automotive Security Misconfiguration', value: 'AUTOMOTIVE' },
    { label: 'Other', value: 'OTHER' }
];

const reportSchema = z.object({
    program_id: z.string().min(1, 'Target program is required'),
    title: z.string().min(5, 'Report title must be at least 5 characters'),
    bugs: z.array(z.object({
        bug_type: z.string().min(1, 'Vulnerability Type is required'),
        severity: z.enum(['NONE', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
        bug_summary: z.string().min(10, 'Summary is too short (min 10 chars)'),
        bug_description: z.string().min(20, 'Description is too short (min 20 chars)'),
        reproduction_steps: z.string().min(20, 'Provide detailed steps (min 20 chars)'),
        poc_details: z.string().min(10, 'PoC details are required'),
        impact: z.string().min(10, 'Impact description is required'),
        recommendation: z.string().optional(),
        asset_identifier: z.string().min(1, 'Asset is required'),
        asset_domain: z.string().optional(),
        vulnerable_parameter: z.string().optional(),
        cwe_type: z.string().optional(),
        endpoint_url: z.string().url('Invalid URL format').or(z.literal('')).optional(),
    })).min(1, 'At least one bug is required'),
});

/* ── Severity config ─────────────────────────────────────────── */
const SEV = [
    { v: 'NONE',     label: 'Info',     ring: 'ring-gray-400',   active: 'bg-gray-500/20 border-gray-400/40 text-gray-300',   idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-gray-400' },
    { v: 'LOW',      label: 'Low',      ring: 'ring-blue-400',   active: 'bg-blue-500/20 border-blue-400/40 text-blue-300',   idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-blue-400' },
    { v: 'MEDIUM',   label: 'Medium',   ring: 'ring-amber-400',  active: 'bg-amber-500/20 border-amber-400/40 text-amber-300',idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-amber-400' },
    { v: 'HIGH',     label: 'High',     ring: 'ring-orange-400', active: 'bg-orange-500/20 border-orange-400/40 text-orange-300', idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-orange-400' },
    { v: 'CRITICAL', label: 'Critical', ring: 'ring-red-400',    active: 'bg-red-500/20 border-red-400/40 text-red-300',      idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-red-400' },
];

const SEV_TEXT = { NONE: 'text-gray-400', LOW: 'text-blue-400', MEDIUM: 'text-amber-400', HIGH: 'text-orange-400', CRITICAL: 'text-red-400' };


/* ── Searchable combobox ─────────────────────────────────────── */
function SearchCombobox({ value, onChange, options, placeholder }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');

    const selected = options.find(o => o.value === value);
    const display = open ? query : (selected?.label ?? '');

    const filtered = query.trim() === ''
        ? options
        : options.filter(o =>
            o.label.toLowerCase().includes(query.toLowerCase()) ||
            o.value.toLowerCase().includes(query.toLowerCase())
          );

    return (
        <div className="relative">
            <Search size={12} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none z-10" />
            <input
                value={display}
                onChange={e => { setQuery(e.target.value); setOpen(true); }}
                onFocus={() => { setOpen(true); setQuery(''); }}
                onBlur={() => setTimeout(() => setOpen(false), 130)}
                placeholder={placeholder}
                autoComplete="off"
                className={F + ' pl-9'}
            />
            {open && filtered.length > 0 && (
                <ul className="absolute z-50 mt-1 w-full max-h-52 overflow-y-auto bg-[#0d0e11] border border-white/10 rounded-2xl shadow-2xl shadow-black/60 py-1">
                    {filtered.slice(0, 60).map(opt => (
                        <li
                            key={opt.value}
                            onMouseDown={e => { e.preventDefault(); onChange(opt.value); setQuery(''); setOpen(false); }}
                            className={`px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                                opt.value === value
                                    ? 'bg-indigo-500/20 text-indigo-300'
                                    : 'text-gray-300 hover:bg-white/[0.06] hover:text-white'
                            }`}
                        >
                            {opt.label}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/* ── Write / Preview textarea ────────────────────────────────── */
function WritePreview({ control, name, rows, placeholder, required }) {
    const [tab, setTab] = useState('write');
    return (
        <Controller
            control={control}
            name={name}
            rules={required ? { required: 'This field is required' } : {}}
            render={({ field, fieldState }) => (
                <div>
                    <div className="flex gap-1 mb-2">
                        {[['write', Pencil, 'Write'], ['preview', Eye, 'Preview']].map(([t, Icon, lbl]) => (
                            <button key={t} type="button" onClick={() => setTab(t)}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                                    tab === t ? 'bg-white/10 text-white' : 'text-gray-600 hover:text-gray-400'
                                }`}>
                                <Icon size={10} />{lbl}
                            </button>
                        ))}
                    </div>
                    {tab === 'write' ? (
                        <textarea
                            {...field}
                            rows={rows}
                            placeholder={placeholder}
                            className={`${F} resize-none leading-relaxed ${fieldState.error ? 'border-red-500/50' : ''}`}
                        />
                    ) : (
                        <div
                            className="bg-black/50 border border-white/10 rounded-2xl px-5 py-4 text-sm text-gray-300 font-mono leading-relaxed whitespace-pre-wrap"
                            style={{ minHeight: `${rows * 1.625}rem` }}
                        >
                            {field.value
                                ? field.value.split('\n').map((line, i) => {
                                    const bold = line.split(/(\*\*[^*]+\*\*)/g).map((p, j) =>
                                        p.startsWith('**') && p.endsWith('**')
                                            ? <strong key={j} className="text-white">{p.slice(2, -2)}</strong>
                                            : p
                                    );
                                    return <div key={i}>{bold || <>&nbsp;</>}</div>;
                                })
                                : <span className="text-gray-600 italic">Nothing to preview yet</span>}
                        </div>
                    )}
                    <ErrorMsg message={fieldState.error?.message} />
                </div>
            )}
        />
    );
}

/* ── Severity pills ──────────────────────────────────────────── */
function SeverityPills({ value, onChange }) {
    return (
        <div className="flex flex-wrap gap-2">
            {SEV.map(s => (
                <button
                    key={s.v}
                    type="button"
                    onClick={() => onChange(s.v)}
                    className={`px-5 py-2 rounded-xl border text-[11px] font-black uppercase tracking-widest transition-all ${
                        value === s.v
                            ? `${s.active} ring-1 ${s.ring} ring-offset-1 ring-offset-black`
                            : s.idle
                    }`}
                >
                    {s.label}
                </button>
            ))}
        </div>
    );
}

/* ── Card shell ──────────────────────────────────────────────── */
function Card({ icon: Icon, title, accent = 'indigo', children }) {
    const a = {
        indigo:  'border-indigo-500/20 text-indigo-400',
        emerald: 'border-emerald-500/20 text-emerald-400',
    };
    return (
        <div className={`border ${a[accent].split(' ')[0]} rounded-[28px] bg-white/[0.02] overflow-hidden`}>
            <div className={`flex items-center gap-3 px-6 py-4 border-b ${a[accent].split(' ')[0]} bg-white/[0.015]`}>
                <Icon size={14} className={a[accent].split(' ')[1]} />
                <span className="text-[10px] font-black text-white uppercase tracking-widest">{title}</span>
            </div>
            <div className="px-6 py-5">{children}</div>
        </div>
    );
}

/* ── Bug card ────────────────────────────────────────────────── */
function BugCard({ index, control, register, remove, errors, total, scopeAssets }) {
    const [open, setOpen] = useState(true);
    const [severity, bugType] = useWatch({
        control,
        name: [`bugs.${index}.severity`, `bugs.${index}.bug_type`],
    });

    return (
        <div className="border border-white/5 rounded-[24px] overflow-hidden transition-all">
            {/* ── Collapsible header ── */}
            <button
                type="button"
                onClick={() => setOpen(p => !p)}
                className="w-full flex items-center justify-between px-6 py-4 bg-white/[0.025] hover:bg-white/[0.04] transition-all border-b border-white/5"
            >
                <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400 font-black text-[10px]">
                        #{index + 1}
                    </div>
                    <span className={`text-[11px] font-black uppercase tracking-widest ${SEV_TEXT[severity] ?? 'text-gray-400'}`}>
                        {severity ?? 'MEDIUM'}
                    </span>
                    <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest truncate max-w-[200px]">
                        {bugType ? VULNERABILITY_TYPES.find(v => v.value === bugType)?.label : 'UNCONFIGURED'}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {total > 1 && (
                        <span
                            role="button"
                            tabIndex={0}
                            onClick={e => { e.stopPropagation(); remove(index); }}
                            onKeyDown={e => e.key === 'Enter' && (e.stopPropagation(), remove(index))}
                            className="p-1.5 rounded-lg text-gray-700 hover:text-red-400 hover:bg-red-500/10 transition-all"
                        >
                            <Trash2 size={13} />
                        </span>
                    )}
                    {open
                        ? <ChevronUp size={14} className="text-violet-400" />
                        : <ChevronDown size={14} className="text-gray-600" />}
                </div>
            </button>

            {open && (
                <div className="px-6 pb-8 pt-6 space-y-10 bg-black/10">

                    {/* SECTION 1: OVERVIEW */}
                    <div className="space-y-6">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 rounded text-[9px] font-black text-indigo-400 uppercase tracking-widest">Section 1</span>
                            <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Overview</h4>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className={LBL}>Affected Asset / Target</label>
                                {scopeAssets.length > 0 ? (
                                    <Controller
                                        control={control}
                                        name={`bugs.${index}.asset_identifier`}
                                        render={({ field }) => (
                                            <SearchCombobox
                                                value={field.value}
                                                onChange={field.onChange}
                                                options={scopeAssets}
                                                placeholder="Search program assets…"
                                            />
                                        )}
                                    />
                                ) : (
                                    <input
                                        {...register(`bugs.${index}.asset_identifier`)}
                                        className={F}
                                        placeholder="e.g. Production Cluster A"
                                    />
                                )}
                                <ErrorMsg message={errors?.bugs?.[index]?.asset_identifier?.message} />
                            </div>
                            <div>
                                <label className={LBL}>Domain / IP</label>
                                <input
                                    {...register(`bugs.${index}.asset_domain`)}
                                    className={F}
                                    placeholder="e.g. api.target.com or 10.0.0.1"
                                />
                                <ErrorMsg message={errors?.bugs?.[index]?.asset_domain?.message} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className={LBL}>Affected Endpoint / Route</label>
                                <input
                                    {...register(`bugs.${index}.endpoint_url`)}
                                    className={F}
                                    placeholder="/api/v1/auth/login"
                                />
                                <ErrorMsg message={errors?.bugs?.[index]?.endpoint_url?.message} />
                            </div>
                            <div>
                                <label className={LBL}>Vulnerable Parameter</label>
                                <input
                                    {...register(`bugs.${index}.vulnerable_parameter`)}
                                    className={F}
                                    placeholder="e.g. redirect_url, user_id"
                                />
                                <ErrorMsg message={errors?.bugs?.[index]?.vulnerable_parameter?.message} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className={LBL}>Vulnerability Type</label>
                                <select {...register(`bugs.${index}.bug_type`)} className={SEL}>
                                    <option value="" className="bg-[#111]">-- Select Type --</option>
                                    {VULNERABILITY_TYPES.map(vt => (
                                        <option key={vt.value} value={vt.value} className="bg-[#111]">{vt.label}</option>
                                    ))}
                                </select>
                                <ErrorMsg message={errors?.bugs?.[index]?.bug_type?.message} />
                            </div>
                            <div>
                                <label className={LBL}>Severity Level</label>
                                <Controller
                                    control={control}
                                    name={`bugs.${index}.severity`}
                                    render={({ field }) => (
                                        <SeverityPills value={field.value} onChange={field.onChange} />
                                    )}
                                />
                            </div>
                        </div>

                        <div>
                            <label className={LBL}>6. Summary</label>
                            <textarea
                                {...register(`bugs.${index}.bug_summary`)}
                                rows={2}
                                placeholder="A brief summary of the discovery and its location within the program's scope."
                                className={F + " resize-none"}
                            />
                            <ErrorMsg message={errors?.bugs?.[index]?.bug_summary?.message} />
                        </div>
                    </div>

                    {/* SECTION 2: DETAILS */}
                    <div className="space-y-6 pt-6 border-t border-white/5">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-0.5 bg-violet-500/10 border border-violet-500/20 rounded text-[9px] font-black text-violet-400 uppercase tracking-widest">Section 2</span>
                            <h4 className="text-[10px] font-black text-white uppercase tracking-widest">Details & Evidence</h4>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className={LBL}>7. Description</label>
                                <WritePreview
                                    control={control}
                                    name={`bugs.${index}.bug_description`}
                                    rows={5}
                                    placeholder="Full technical explanation of the vulnerability and its root cause."
                                    required
                                />
                            </div>
                            <div>
                                <label className={LBL}>8. Impact</label>
                                <textarea
                                    {...register(`bugs.${index}.impact`)}
                                    rows={3}
                                    placeholder="Potential consequences and real-world effect of this vulnerability."
                                    className={F + " resize-none"}
                                />
                                <ErrorMsg message={errors?.bugs?.[index]?.impact?.message} />
                            </div>
                            <div>
                                <label className={LBL}>9. Steps to Reproduce</label>
                                <WritePreview
                                    control={control}
                                    name={`bugs.${index}.reproduction_steps`}
                                    rows={5}
                                    placeholder={"1. Navigate to...\n2. Enter payload...\n3. Observe..."}
                                    required
                                />
                            </div>
                            <div>
                                <label className={LBL}>10. Proof of Concept (PoC)</label>
                                <textarea
                                    {...register(`bugs.${index}.poc_details`)}
                                    rows={3}
                                    placeholder="Functional payloads, raw HTTP requests, or command sequences."
                                    className={F + " resize-none"}
                                />
                                <ErrorMsg message={errors?.bugs?.[index]?.poc_details?.message} />
                            </div>
                            <div>
                                <label className={LBL}>11. Recommendation</label>
                                <textarea
                                    {...register(`bugs.${index}.recommendation`)}
                                    rows={3}
                                    placeholder="Suggested practical, actionable mitigation steps or fixes."
                                    className={F + " resize-none"}
                                />
                                <ErrorMsg message={errors?.bugs?.[index]?.recommendation?.message} />
                            </div>
                        </div>
                    </div>

                </div>
            )}
        </div>
    );
}

/* ── Main page ───────────────────────────────────────────────── */
export default function SubmitReport() {
    const [isLoading, setIsLoading] = useState(false);
    const [attachments, setAttachments] = useState([]);
    const navigate = useNavigate();

    const { data: applications, isLoading: isAppsLoading } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => {
            const res = await applicationsApi.myApplications();
            return res.data.filter(app => app.status === 'ACTIVE');
        },
    });

    const { register, control, handleSubmit, watch, formState: { errors } } = useForm({
        resolver: zodResolver(reportSchema),
        defaultValues: {
            program_id: '',
            title: '',
            bugs: [{
                bug_type: '',
                severity: 'MEDIUM',
                bug_summary: '',
                bug_description: '',
                reproduction_steps: '',
                poc_details: '',
                impact: '',
                recommendation: '',
                asset_identifier: '',
                asset_domain: '',
                vulnerable_parameter: '',
                cwe_type: '',
                endpoint_url: '',
            }],
        },
    });

    const { fields, append, remove } = useFieldArray({ control, name: 'bugs' });

    /* fetch scope when program changes */
    const selectedProgramId = watch('program_id');
    const { data: scopeData } = useQuery({
        queryKey: ['programScope', selectedProgramId],
        queryFn: () => programsApi.getScope(selectedProgramId).then(r => r.data),
        enabled: !!selectedProgramId,
        retry: false,
    });
    const scopeAssets = (scopeData ?? [])
        .filter(s => s.is_in_scope)
        .map(s => ({ value: s.asset_identifier, label: s.asset_identifier }));

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        const valid = files.filter(f => f.size <= 10 * 1024 * 1024);
        if (valid.length < files.length) toast.error('Some files exceed 10 MB and were skipped.');
        setAttachments(prev => [...prev, ...valid]);
    };

    const removeFile = (i) => setAttachments(prev => prev.filter((_, idx) => idx !== i));

    const addBug = () => append({
        bug_type: '', severity: 'MEDIUM',
        bug_summary: '', bug_description: '',
        reproduction_steps: '', poc_details: '',
        impact: '', recommendation: '',
        asset_identifier: '', asset_domain: '',
        vulnerable_parameter: '', cwe_type: '',
        endpoint_url: '',
    });

    const onSubmit = async (data) => {
        if (!data.program_id) { toast.error('Select a target program first.'); return; }
        try {
            setIsLoading(true);
            const app = (applications ?? []).find(a => a.program_id === data.program_id);
            if (!app) throw new Error('No active application found for this program.');
            const res = await reportsApi.create({
                application_id: app.application_id,
                title: data.title,
                status: 'SUBMITTED',
                bugs: data.bugs,
            });
            if (attachments.length > 0) {
                toast.info(`Uploading ${attachments.length} file${attachments.length > 1 ? 's' : ''}…`);
                for (const file of attachments) await reportsApi.uploadAttachment(res.data.report_id, file);
            }
            toast.success('Report submitted successfully.');
            navigate('/researcher/reports');
        } catch (err) {
            toast.error(err.userMessage ?? err.message ?? 'Failed to submit report.');
        } finally {
            setIsLoading(false);
        }
    };

    if (isAppsLoading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

    if (!(applications?.length)) {
        return (
            <div className="max-w-xl mx-auto mt-16 p-10 bg-white/[0.02] border border-white/5 rounded-[32px] text-center">
                <AlertCircle className="h-12 w-12 text-amber-400 mx-auto mb-5" />
                <h2 className="text-lg font-black text-white uppercase tracking-widest mb-2">No Active Authorizations</h2>
                <p className="text-sm text-gray-500 mb-8">You need an approved application with a signed NDA to submit a vulnerability report.</p>
                <button onClick={() => navigate('/programs')} className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all">
                    Browse Programs
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-[1400px] mx-auto pb-20">
            <PageHeader
                title="Submit Vulnerability Report"
                subtitle="Fill in report details and evidence on the left — add each vulnerability on the right."
            />

            <form onSubmit={handleSubmit(onSubmit)}>
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

                    {/* ══ LEFT COLUMN (2/5) ══ */}
                    <div className="lg:col-span-2 flex flex-col gap-4 lg:sticky lg:top-6">

                        {/* Report Details */}
                        <Card icon={FileText} title="Report Details" accent="indigo">
                            <div className="space-y-4">
                                <div>
                                    <label className={LBL}>Target Program</label>
                                    <select
                                        {...register('program_id')}
                                        className={SEL}
                                    >
                                        <option value="" className="bg-[#111]">— Choose the program you are reporting against —</option>
                                        {applications.map(app => (
                                            <option key={app.program_id} value={app.program_id} className="bg-[#111]">
                                                {app.program_title ?? `Program ${app.program_id.substring(0, 8).toUpperCase()}`}
                                            </option>
                                        ))}
                                    </select>
                                    <ErrorMsg message={errors.program_id?.message} />
                                    {scopeAssets.length > 0 && (
                                        <p className="mt-1.5 text-[10px] font-black text-emerald-500 uppercase tracking-widest">
                                            {scopeAssets.length} in-scope asset{scopeAssets.length > 1 ? 's' : ''} loaded
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={LBL}>Report Title</label>
                                    <input
                                        {...register('title')}
                                        className={F}
                                        placeholder="e.g. SQL Injection in /api/users allows full auth bypass"
                                    />
                                    <ErrorMsg message={errors.title?.message} />
                                </div>
                            </div>
                        </Card>

                        {/* Proof of Concept */}
                        <Card
                            icon={Paperclip}
                            title={`Proof of Concept${attachments.length > 0 ? ` · ${attachments.length} file${attachments.length > 1 ? 's' : ''}` : ''}`}
                            accent="emerald"
                        >
                            <div className="space-y-3">
                                <label className="flex flex-col items-center gap-3 p-6 border-2 border-dashed border-white/10 rounded-2xl bg-white/[0.015] hover:bg-white/[0.03] hover:border-emerald-500/30 transition-all cursor-pointer group">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Upload size={16} className="text-emerald-400" />
                                    </div>
                                    <div className="text-center">
                                        <div className="text-xs font-black text-white uppercase tracking-widest mb-0.5">Drop or click to attach</div>
                                        <div className="text-[10px] font-black text-gray-600 uppercase tracking-widest">PNG · JPG · PDF · MP4 — Max 10 MB</div>
                                    </div>
                                    <input type="file" multiple onChange={handleFileChange} className="hidden" accept="image/jpeg,image/png,application/pdf,video/mp4" />
                                </label>

                                {attachments.length > 0 && (
                                    <ul className="space-y-1.5">
                                        {attachments.map((file, i) => (
                                            <li key={i} className="flex items-center justify-between px-4 py-2.5 bg-emerald-500/5 border border-emerald-500/15 rounded-xl">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                                                    <span className="text-[11px] font-mono text-emerald-300 truncate">{file.name}</span>
                                                    <span className="text-[9px] font-black text-gray-600 shrink-0">{(file.size / 1024).toFixed(0)} KB</span>
                                                </div>
                                                <button type="button" onClick={() => removeFile(i)} className="text-gray-600 hover:text-red-400 transition-colors ml-3 shrink-0">
                                                    <X size={13} />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </Card>

                    </div>

                    {/* ══ RIGHT COLUMN (3/5): Vulnerabilities ══ */}
                    <div className="lg:col-span-3 space-y-3">

                        {/* Header row */}
                        <div className="flex items-center justify-between px-1">
                            <div className="flex items-center gap-3">
                                <Bug size={14} className="text-violet-400" />
                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Vulnerabilities</span>
                                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black text-violet-400 bg-violet-500/10 border border-violet-500/20 uppercase tracking-widest">
                                    {fields.length} bug{fields.length > 1 ? 's' : ''}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={addBug}
                                className="flex items-center gap-1.5 px-4 py-2 bg-violet-500/10 border border-violet-500/20 text-violet-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-violet-500/20 transition-all"
                            >
                                <Plus size={12} /> Add Bug
                            </button>
                        </div>

                        {/* Bug cards */}
                        {fields.map((field, index) => (
                            <BugCard
                                key={field.id}
                                index={index}
                                control={control}
                                register={register}
                                remove={remove}
                                errors={errors}
                                total={fields.length}
                                scopeAssets={scopeAssets}
                            />
                        ))}

                    </div>
                </div>

                {/* ══ FULL-WIDTH ACTIONS ══ */}
                <div className="flex flex-col sm:flex-row gap-3 mt-8 pt-6 border-t border-white/5">
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:opacity-50 text-white rounded-2xl text-sm font-black uppercase tracking-widest shadow-2xl shadow-emerald-600/20 transition-all flex items-center justify-center gap-3"
                    >
                        {isLoading
                            ? <><Loader2 className="animate-spin h-4 w-4" />Submitting…</>
                            : <><ShieldAlert size={16} />Submit Report</>}
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="sm:w-52 py-4 bg-red-500/10 hover:bg-red-500/20 active:bg-red-500/30 text-red-400 hover:text-red-300 rounded-2xl text-sm font-black uppercase tracking-widest transition-all border border-red-500/20 hover:border-red-500/40"
                    >
                        Cancel
                    </button>
                </div>

            </form>
        </div>
    );
}
