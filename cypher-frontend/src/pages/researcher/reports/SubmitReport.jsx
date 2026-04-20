import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, applicationsApi, programsApi } from '../../../api';
import { PageHeader, LoadingSpinner } from '../../../components/common';
import { useForm, useFieldArray, Controller, useWatch } from 'react-hook-form';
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

/* ── CWE list ────────────────────────────────────────────────── */
const CWE_LIST = [
    { value: 'CWE-79',   label: 'Cross-Site Scripting / XSS (CWE-79)' },
    { value: 'CWE-89',   label: 'SQL Injection (CWE-89)' },
    { value: 'CWE-22',   label: 'Path Traversal (CWE-22)' },
    { value: 'CWE-78',   label: 'OS Command Injection (CWE-78)' },
    { value: 'CWE-94',   label: 'Code Injection (CWE-94)' },
    { value: 'CWE-95',   label: 'Eval Injection (CWE-95)' },
    { value: 'CWE-352',  label: 'CSRF - Cross-Site Request Forgery (CWE-352)' },
    { value: 'CWE-918',  label: 'Server-Side Request Forgery / SSRF (CWE-918)' },
    { value: 'CWE-611',  label: 'XXE - XML External Entity Injection (CWE-611)' },
    { value: 'CWE-434',  label: 'Unrestricted File Upload (CWE-434)' },
    { value: 'CWE-502',  label: 'Deserialization of Untrusted Data (CWE-502)' },
    { value: 'CWE-287',  label: 'Improper Authentication (CWE-287)' },
    { value: 'CWE-306',  label: 'Missing Authentication for Critical Function (CWE-306)' },
    { value: 'CWE-639',  label: 'IDOR - Authorization Bypass via User-Controlled Key (CWE-639)' },
    { value: 'CWE-284',  label: 'Improper Access Control (CWE-284)' },
    { value: 'CWE-862',  label: 'Missing Authorization (CWE-862)' },
    { value: 'CWE-863',  label: 'Incorrect Authorization (CWE-863)' },
    { value: 'CWE-200',  label: 'Exposure of Sensitive Information (CWE-200)' },
    { value: 'CWE-209',  label: 'Information Exposure Through Error Messages (CWE-209)' },
    { value: 'CWE-312',  label: 'Cleartext Storage of Sensitive Information (CWE-312)' },
    { value: 'CWE-319',  label: 'Cleartext Transmission of Sensitive Data (CWE-319)' },
    { value: 'CWE-798',  label: 'Hardcoded Credentials (CWE-798)' },
    { value: 'CWE-307',  label: 'No Rate Limiting / Brute Force (CWE-307)' },
    { value: 'CWE-601',  label: 'Open Redirect (CWE-601)' },
    { value: 'CWE-1021', label: 'Clickjacking / UI Redress Attack (CWE-1021)' },
    { value: 'CWE-614',  label: 'Sensitive Cookie Without Secure Flag (CWE-614)' },
    { value: 'CWE-1004', label: 'Cookie Without HttpOnly Flag (CWE-1004)' },
    { value: 'CWE-384',  label: 'Session Fixation (CWE-384)' },
    { value: 'CWE-613',  label: 'Insufficient Session Expiration (CWE-613)' },
    { value: 'CWE-640',  label: 'Weak Password Recovery Mechanism (CWE-640)' },
    { value: 'CWE-521',  label: 'Weak Password Requirements (CWE-521)' },
    { value: 'CWE-327',  label: 'Use of Broken Cryptographic Algorithm (CWE-327)' },
    { value: 'CWE-338',  label: 'Cryptographically Weak PRNG (CWE-338)' },
    { value: 'CWE-759',  label: 'Password Hash Without Salt (CWE-759)' },
    { value: 'CWE-345',  label: 'Insufficient Verification of Data Authenticity (CWE-345)' },
    { value: 'CWE-346',  label: 'Origin Validation Error / CORS Misconfiguration (CWE-346)' },
    { value: 'CWE-400',  label: 'Uncontrolled Resource Consumption / DoS (CWE-400)' },
    { value: 'CWE-770',  label: 'Allocation Without Limits / DoS (CWE-770)' },
    { value: 'CWE-776',  label: 'Billion Laughs / XML DoS (CWE-776)' },
    { value: 'CWE-787',  label: 'Out-of-bounds Write (CWE-787)' },
    { value: 'CWE-125',  label: 'Out-of-bounds Read (CWE-125)' },
    { value: 'CWE-416',  label: 'Use After Free (CWE-416)' },
    { value: 'CWE-476',  label: 'NULL Pointer Dereference (CWE-476)' },
    { value: 'CWE-190',  label: 'Integer Overflow or Wraparound (CWE-190)' },
    { value: 'CWE-120',  label: 'Buffer Overflow (CWE-120)' },
    { value: 'CWE-369',  label: 'Divide by Zero (CWE-369)' },
    { value: 'OTHER',    label: 'Other / Not Listed' },
];

/* ── Severity config ─────────────────────────────────────────── */
const SEV = [
    { v: 'NONE',     label: 'Info',     ring: 'ring-gray-400',   active: 'bg-gray-500/20 border-gray-400/40 text-gray-300',   idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-gray-400' },
    { v: 'LOW',      label: 'Low',      ring: 'ring-blue-400',   active: 'bg-blue-500/20 border-blue-400/40 text-blue-300',   idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-blue-400' },
    { v: 'MEDIUM',   label: 'Medium',   ring: 'ring-amber-400',  active: 'bg-amber-500/20 border-amber-400/40 text-amber-300',idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-amber-400' },
    { v: 'HIGH',     label: 'High',     ring: 'ring-orange-400', active: 'bg-orange-500/20 border-orange-400/40 text-orange-300', idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-orange-400' },
    { v: 'CRITICAL', label: 'Critical', ring: 'ring-red-400',    active: 'bg-red-500/20 border-red-400/40 text-red-300',      idle: 'bg-white/[0.02] border-white/10 text-gray-600 hover:text-red-400' },
];

const SEV_TEXT = { NONE: 'text-gray-400', LOW: 'text-blue-400', MEDIUM: 'text-amber-400', HIGH: 'text-orange-400', CRITICAL: 'text-red-400' };

/* ── Description template ────────────────────────────────────── */
const DESC_TEMPLATE =
`**Affected target, feature, or URL:**
[Enter the specific URL, endpoint, or feature affected]

**Description of the problem:**
[Describe the issue in detail. Provide a plausible attack scenario. Do not copy-paste generic descriptions.]

**References:**
[Add links to any CVEs, write-ups, or related material — leave blank if none]`;

const STEPS_TEMPLATE =
`1. Navigate to [URL]
2. [Perform the specific action — enter payload, modify parameter, etc.]
3. [Observe the unexpected behavior]
4. [Confirm impact — what data/access was exposed]`;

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
                            className={F + ' resize-none leading-relaxed'}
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
                    {fieldState.error && (
                        <p className="mt-1.5 text-[10px] font-black text-red-400 uppercase tracking-widest">{fieldState.error.message}</p>
                    )}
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
        <div className="border border-white/5 rounded-[24px] overflow-hidden">
            {/* ── Collapsible header ── */}
            <button
                type="button"
                onClick={() => setOpen(p => !p)}
                className="w-full flex items-center justify-between px-6 py-4 bg-white/[0.025] hover:bg-white/[0.04] transition-all"
            >
                <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400 font-black text-[10px]">
                        #{index + 1}
                    </div>
                    <span className={`text-[11px] font-black uppercase tracking-widest ${SEV_TEXT[severity] ?? 'text-gray-400'}`}>
                        {severity ?? 'MEDIUM'}
                    </span>
                    <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest">
                        {bugType ?? 'XSS'}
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
                <div className="px-6 pb-6 pt-5 space-y-6 bg-black/10">

                    {/* Asset + Endpoint */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className={LBL}>Affected Asset / URL</label>
                            {scopeAssets.length > 0 ? (
                                <Controller
                                    control={control}
                                    name={`bugs.${index}.asset_identifier`}
                                    rules={{ required: 'Required' }}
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
                                    {...register(`bugs.${index}.asset_identifier`, { required: 'Required' })}
                                    className={F}
                                    placeholder="e.g. api.target.com/v1/users"
                                />
                            )}
                            {errors?.bugs?.[index]?.asset_identifier && (
                                <p className="mt-1.5 text-[10px] font-black text-red-400 uppercase tracking-widest">
                                    {errors.bugs[index].asset_identifier.message}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className={LBL}>Vulnerable Endpoint URL</label>
                            <input
                                {...register(`bugs.${index}.endpoint_url`)}
                                className={F}
                                placeholder="https://target.com/api/v1/resource"
                                type="url"
                            />
                        </div>
                    </div>

                    {/* CWE (searchable) + Bug Class */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className={LBL}>Weakness / CWE</label>
                            <Controller
                                control={control}
                                name={`bugs.${index}.cwe_type`}
                                render={({ field }) => (
                                    <SearchCombobox
                                        value={field.value}
                                        onChange={field.onChange}
                                        options={CWE_LIST}
                                        placeholder="Search weakness… (e.g. XSS, SQLi, SSRF)"
                                    />
                                )}
                            />
                        </div>
                        <div>
                            <label className={LBL}>Bug Class</label>
                            <select {...register(`bugs.${index}.bug_type`)} className={SEL}>
                                <option value="XSS"             className="bg-[#111]">XSS</option>
                                <option value="SQLI"            className="bg-[#111]">SQL Injection</option>
                                <option value="IDOR"            className="bg-[#111]">IDOR</option>
                                <option value="CSRF"            className="bg-[#111]">CSRF</option>
                                <option value="SSRF"            className="bg-[#111]">SSRF</option>
                                <option value="RCE"             className="bg-[#111]">RCE</option>
                                <option value="BUSINESS_LOGIC"  className="bg-[#111]">Business Logic</option>
                                <option value="INFO_DISCLOSURE" className="bg-[#111]">Info Disclosure</option>
                                <option value="OTHER"           className="bg-[#111]">Other</option>
                            </select>
                        </div>
                    </div>

                    {/* Severity pills */}
                    <div>
                        <label className={LBL}>Severity</label>
                        <Controller
                            control={control}
                            name={`bugs.${index}.severity`}
                            render={({ field }) => (
                                <SeverityPills value={field.value} onChange={field.onChange} />
                            )}
                        />
                    </div>

                    {/* Description (Write/Preview) */}
                    <div>
                        <label className={LBL}>Description & Impact</label>
                        <WritePreview
                            control={control}
                            name={`bugs.${index}.description`}
                            rows={7}
                            placeholder="Explain what the vulnerability is, why it exists, and the business impact if exploited…"
                            required
                        />
                    </div>

                    {/* Steps (Write/Preview) */}
                    <div>
                        <label className={LBL}>Steps to Reproduce</label>
                        <WritePreview
                            control={control}
                            name={`bugs.${index}.steps_to_reproduce`}
                            rows={5}
                            placeholder={"1. Navigate to [URL]\n2. Enter payload\n3. Observe result"}
                            required
                        />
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
        defaultValues: {
            program_id: '',
            title: '',
            bugs: [{
                bug_type: 'XSS',
                severity: 'MEDIUM',
                description: DESC_TEMPLATE,
                steps_to_reproduce: STEPS_TEMPLATE,
                asset_identifier: '',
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
        bug_type: 'XSS', severity: 'MEDIUM',
        description: DESC_TEMPLATE, steps_to_reproduce: STEPS_TEMPLATE,
        asset_identifier: '', cwe_type: '', endpoint_url: '',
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
                                        {...register('program_id', { required: 'Select a program' })}
                                        className={SEL}
                                    >
                                        <option value="" className="bg-[#111]">— Choose the program you are reporting against —</option>
                                        {applications.map(app => (
                                            <option key={app.program_id} value={app.program_id} className="bg-[#111]">
                                                {app.program_title ?? `Program ${app.program_id.substring(0, 8).toUpperCase()}`}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.program_id && (
                                        <p className="mt-1.5 text-[10px] font-black text-red-400 uppercase tracking-widest">{errors.program_id.message}</p>
                                    )}
                                    {scopeAssets.length > 0 && (
                                        <p className="mt-1.5 text-[10px] font-black text-emerald-500 uppercase tracking-widest">
                                            {scopeAssets.length} in-scope asset{scopeAssets.length > 1 ? 's' : ''} loaded
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className={LBL}>Report Title</label>
                                    <input
                                        {...register('title', { required: 'Title is required' })}
                                        className={F}
                                        placeholder="e.g. SQL Injection in /api/users allows full auth bypass"
                                    />
                                    {errors.title && (
                                        <p className="mt-1.5 text-[10px] font-black text-red-400 uppercase tracking-widest">{errors.title.message}</p>
                                    )}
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
