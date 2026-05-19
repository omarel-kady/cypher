import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { reportsApi, applicationsApi, programsApi } from '../../../api';
import { PageHeader, LoadingSpinner, ErrorMsg } from '../../../components/common';
import { useForm, useFieldArray, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    ShieldAlert, Plus, Trash2, Upload, Loader2, AlertCircle,
    ChevronDown, ChevronUp, FileText, Paperclip, CheckCircle2,
    X, Eye, Pencil, Search, Bug, Save, History, RotateCcw
} from 'lucide-react';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import { PremiumDropdown } from '../../../components/PremiumUI';
import { formatMoney } from '../../../utils/money';

/* ── Style constants ─────────────────────────────────────────── */
const F = 'w-full bg-black/50 border border-white/10 rounded-2xl px-5 py-3.5 text-sm text-white font-mono outline-none focus:border-indigo-500/60 focus:bg-black/70 transition-all placeholder:text-zinc-500';
const LBL = 'block text-xs text-zinc-450 mb-1.5 ml-1';

/* ── Vulnerability Types ──────────────────────────────────────── */
const VULNERABILITY_TYPE_GROUPS = [
    {
        category: 'Server Security Misconfiguration',
        types: [
            'Missing security headers', 'Directory listing enabled', 'Default server credentials',
            'Exposed admin panels', 'Improper file permissions', 'Debug mode enabled',
            'Misconfigured web server', 'Misconfigured SSL/TLS', 'Unrestricted file uploads',
        ],
    },
    {
        category: 'Server-Side Injection',
        types: [
            'SQL Injection', 'NoSQL Injection', 'Command Injection', 'LDAP Injection',
            'XML Injection (XXE)', 'Server-Side Template Injection (SSTI)', 'Header Injection',
        ],
    },
    {
        category: 'Broken Authentication & Session Management',
        types: [
            'Weak password policy', 'Missing MFA enforcement', 'Session fixation', 'Session ID exposure',
            'Missing login rate limiting', 'Poor session timeout', 'Insecure remember-me tokens',
        ],
    },
    {
        category: 'Sensitive Data Exposure',
        types: [
            'Plaintext secrets', 'Improper encryption', 'Sensitive data in logs',
            'Hardcoded credentials', 'Exposed PII/financial data',
        ],
    },
    { category: 'Cross-Site Scripting (XSS)', types: ['Stored XSS', 'Reflected XSS', 'DOM XSS'] },
    {
        category: 'Broken Access Control (BAC)',
        types: [
            'IDOR', 'Horizontal privilege escalation', 'Vertical privilege escalation',
            'Missing role/permission checks', 'Forced browsing',
        ],
    },
    { category: 'Cross-Site Request Forgery (CSRF)', types: ['Missing CSRF tokens', 'Predictable CSRF tokens', 'CSRF bypass'] },
    { category: 'Application-Level DoS', types: ['Resource exhaustion', 'Heavy database queries', 'Regex DoS', 'Large file upload DoS'] },
    { category: 'Unvalidated Redirects & Forwards', types: ['Open redirect', 'Open forward'] },
    {
        category: 'External Behavior',
        types: ['Data leakage to external services', 'Misconfigured webhooks', 'Unsafe third-party integrations'],
    },
    {
        category: 'Insufficient Security Configurability',
        types: [
            'Lack of admin security options', 'Missing audit/logging configuration',
            'No session security enforcement', 'No password policy configuration',
        ],
    },
    {
        category: 'Using Components with Known Vulnerabilities',
        types: ['Outdated libraries', 'Vulnerable frameworks', 'Unsupported dependencies', 'Deprecated software components'],
    },
    { category: 'Insecure Data Storage', types: ['Unencrypted data', 'Exposed storage buckets', 'Sensitive data in cache', 'Insecure local storage'] },
    { category: 'Lack of Binary Hardening', types: ['No ASLR', 'No DEP', 'Missing code signing', 'Debug symbols included', 'Writable/executable memory'] },
    { category: 'Insecure Data Transport', types: ['Unencrypted communication', 'Weak TLS', 'Missing certificate pinning', 'Deprecated protocols'] },
    { category: 'Insecure OS / Firmware', types: ['Outdated OS/firmware', 'Unpatched kernel', 'Insecure bootloader', 'Disabled security modules'] },
    { category: 'Broken Cryptography', types: ['Weak hashing algorithms', 'Insecure encryption modes', 'Insufficient key length', 'Hardcoded crypto keys', 'Poor randomness'] },
    { category: 'Privacy Concerns', types: ['Excessive data collection', 'Unnecessary tracking', 'Data sharing without notice', 'Weak anonymization'] },
    { category: 'Network Security Misconfiguration', types: ['Exposed ports', 'Weak firewall rules', 'No network segmentation', 'Public internal services'] },
    { category: 'Mobile Security Misconfiguration', types: ['Debugging enabled in production', 'Insecure deep links', 'Unsafe WebView configuration', 'No root/jailbreak detection', 'Insecure local storage'] },
    { category: 'Client-Side Injection', types: ['DOM injection', 'Template injection', 'JavaScript injection', 'URL-based injection'] },
    { category: 'Automotive Security Misconfiguration', types: ['Unsecured CAN bus', 'Weak ECU authentication', 'Exposed telematics APIs', 'Insecure firmware update'] },
];

const LEGACY_BUG_TYPE_LABELS = {
    SERVER_MISCONFIG: 'Server Security Misconfiguration',
    SERVER_INJECTION: 'Server-Side Injection',
    BROKEN_AUTH: 'Broken Authentication & Session Management',
    SENSITIVE_DATA: 'Sensitive Data Exposure',
    XSS: 'Cross-Site Scripting (XSS)',
    BAC: 'Broken Access Control (BAC)',
    CSRF: 'Cross-Site Request Forgery (CSRF)',
    DOS: 'Application-Level DoS',
    REDIRECTS: 'Unvalidated Redirects & Forwards',
    EXTERNAL_BEHAVIOR: 'External Behavior',
    INSUFFICIENT_CONFIG: 'Insufficient Security Configurability',
    KNOWN_VULNS: 'Using Components with Known Vulnerabilities',
    INSECURE_STORAGE: 'Insecure Data Storage',
    BINARY_HARDENING: 'Lack of Binary Hardening',
    INSECURE_TRANSPORT: 'Insecure Data Transport',
    FIRMWARE: 'Insecure OS / Firmware',
    BROKEN_CRYPTO: 'Broken Cryptography',
    PRIVACY: 'Privacy Concerns',
    NETWORK_MISCONFIG: 'Network Security Misconfiguration',
    MOBILE_MISCONFIG: 'Mobile Security Misconfiguration',
    CLIENT_INJECTION: 'Client-Side Injection',
    AUTOMOTIVE: 'Automotive Security Misconfiguration',
    OTHER: 'Other',
};

const VULNERABILITY_CATEGORIES = VULNERABILITY_TYPE_GROUPS.map(({ category }) => ({ label: category, value: category }));

const buildBugTypeValue = (category, type) => category && type ? `${category} > ${type}` : '';

const getBugTypeCategory = (bug) => bug?.bug_type_category || parseBugTypeValue(bug?.bug_type).category;

const parseBugTypeValue = (value) => {
    if (!value) return { category: '', type: '' };

    const [category, ...typeParts] = value.split(' > ');
    const type = typeParts.join(' > ');

    if (type && VULNERABILITY_TYPE_GROUPS.some(group => group.category === category && group.types.includes(type))) {
        return { category, type };
    }

    const legacyCategory = LEGACY_BUG_TYPE_LABELS[value];
    if (legacyCategory) {
        return { category: legacyCategory, type: '' };
    }

    return { category: '', type: '' };
};

const getBugTypeDisplayLabel = (value) => value ? (LEGACY_BUG_TYPE_LABELS[value] || value) : '';

// Schema for SUBMISSION (strict)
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
        endpoint_url: z.string().trim().refine(
            (value) => !value || value.startsWith('/') || /^https?:\/\//i.test(value),
            'Enter a full URL or a relative path starting with /'
        ).optional(),
    })).min(1, 'At least one bug is required'),
});

const SEV = [
    { v: 'NONE',     label: 'Info',     ring: 'ring-zinc-400',   active: 'bg-zinc-550/20 border-zinc-400/40 text-zinc-300',   idle: 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-zinc-300' },
    { v: 'LOW',      label: 'Low',      ring: 'ring-blue-400',   active: 'bg-blue-500/20 border-blue-400/40 text-blue-300',   idle: 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-blue-400' },
    { v: 'MEDIUM',   label: 'Medium',   ring: 'ring-amber-400',  active: 'bg-amber-500/20 border-amber-400/40 text-amber-300',idle: 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-amber-400' },
    { v: 'HIGH',     label: 'High',     ring: 'ring-orange-400', active: 'bg-orange-500/20 border-orange-400/40 text-orange-300', idle: 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-orange-400' },
    { v: 'CRITICAL', label: 'Critical', ring: 'ring-red-400',    active: 'bg-red-500/20 border-red-400/40 text-red-300',      idle: 'bg-white/[0.02] border-white/10 text-zinc-400 hover:text-red-400' },
];

const SEV_TEXT = { NONE: 'text-zinc-400', LOW: 'text-blue-400', MEDIUM: 'text-amber-400', HIGH: 'text-orange-400', CRITICAL: 'text-red-400' };

/* ── Searchable combobox ─────────────────────────────────────── */
function SearchCombobox({ value, onChange, options, placeholder, icon: Icon, disabled = false, hasError = false, emptyMessage = 'No results found' }) {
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
            {Icon ? (
                <Icon size={12} className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500 pointer-events-none z-10" />
            ) : (
                <Search size={12} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none z-10" />
            )}
            <input
                disabled={disabled}
                value={display}
                onChange={e => { setQuery(e.target.value); setOpen(true); }}
                onFocus={() => {
                    if (!disabled) {
                        setOpen(true);
                        setQuery('');
                    }
                }}
                onBlur={() => setTimeout(() => setOpen(false), 130)}
                placeholder={placeholder}
                autoComplete="off"
                className={`${F} pl-9 pr-10 ${hasError ? 'border-red-500/50' : ''} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            />
            <ChevronDown size={14} className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${hasError ? 'text-red-400' : 'text-zinc-600'} ${open ? 'rotate-180' : ''}`} />
            <AnimatePresence>
                {open && !disabled && (
                    <motion.ul
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="absolute z-50 mt-2 w-full max-h-52 overflow-y-auto bg-[#0a0a0c]/95 backdrop-blur-2xl border border-white/10 rounded-[24px] shadow-[0_20px_50px_rgba(0,0,0,0.8)] py-2 custom-scrollbar"
                    >
                        {filtered.length > 0 ? filtered.slice(0, 60).map(opt => (
                            <li
                                key={opt.value}
                                onMouseDown={e => { e.preventDefault(); onChange(opt.value); setQuery(''); setOpen(false); }}
                                className={`px-5 py-3 text-xs font-semibold uppercase tracking-widest cursor-pointer transition-all mx-1 rounded-xl ${
                                    opt.value === value
                                        ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                                        : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                                }`}
                            >
                                {opt.label}
                            </li>
                        )) : (
                            <li className="px-5 py-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">
                                {emptyMessage}
                            </li>
                        )}
                    </motion.ul>
                )}
            </AnimatePresence>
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
            render={({ field, fieldState }) => (
                <div>
                    <div className="flex gap-1 mb-2">
                        {[['write', Pencil, 'Write'], ['preview', Eye, 'Preview']].map(([t, Icon, lbl]) => (
                            <button key={t} type="button" onClick={() => setTab(t)}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-widest transition-all ${
                                    tab === t ? 'bg-white/10 text-white' : 'text-zinc-450 hover:text-zinc-350'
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
                                : <span className="text-zinc-500 italic">Nothing to preview yet</span>}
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
                    className={`px-5 py-2 rounded-xl border text-xs font-semibold uppercase tracking-widest transition-all ${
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
function Card({ icon: Icon, title, accent = 'indigo', allowOverflow = false, children }) {
    const a = {
        indigo:  'border-indigo-500/20 text-indigo-400',
        emerald: 'border-emerald-500/20 text-emerald-400',
    };
    return (
        <div className={`border ${a[accent].split(' ')[0]} rounded-2xl bg-white/[0.02] ${allowOverflow ? 'overflow-visible' : 'overflow-hidden'}`}>
            <div className={`flex items-center gap-3 px-6 py-4 border-b ${a[accent].split(' ')[0]} bg-white/[0.015]`}>
                <Icon size={14} className={a[accent].split(' ')[1]} />
                <span className="text-xs font-semibold text-white uppercase tracking-widest">{title}</span>
            </div>
            <div className="px-6 py-5">{children}</div>
        </div>
    );
}

/* ── Bug card ────────────────────────────────────────────────── */
function BugCard({ index, control, register, remove, errors, total, scopeAssets, programDetail, setValue }) {
    const [open, setOpen] = useState(true);
    const [severity, bugType, bugTypeCategory] = useWatch({
        control,
        name: [`bugs.${index}.severity`, `bugs.${index}.bug_type`, `bugs.${index}.bug_type_category`],
    });
    const selectedType = parseBugTypeValue(bugType).type;
    const selectedCategory = bugTypeCategory || parseBugTypeValue(bugType).category;
    const subtypeOptions = (VULNERABILITY_TYPE_GROUPS.find(group => group.category === selectedCategory)?.types || []).map(type => ({
        label: type,
        value: type,
    }));

    // Auto-expand if there are errors in this bug
    useEffect(() => {
        if (errors?.bugs?.[index]) {
            setOpen(true);
        }
    }, [errors?.bugs?.[index]]);

    return (
        <div className={`border rounded-[24px] overflow-hidden transition-all ${errors?.bugs?.[index] ? 'border-red-500/30 shadow-[0_0_0_1px_rgba(239,68,68,0.1)]' : 'border-white/5'}`}>
            <button
                type="button"
                onClick={() => setOpen(p => !p)}
                data-bug-card={index}
                className={`w-full flex items-center justify-between px-6 py-4 bg-white/[0.025] hover:bg-white/[0.04] transition-all border-b border-white/5 ${errors?.bugs?.[index] ? 'border-red-500/30' : ''}`}
            >
                <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400 font-semibold text-xs">
                        #{index + 1}
                    </div>
                    <span className={`text-xs font-semibold uppercase tracking-widest ${SEV_TEXT[severity] ?? 'text-zinc-400'}`}>
                        {severity ?? 'MEDIUM'}
                    </span>
                    <span className="text-xs font-semibold text-zinc-450 uppercase tracking-widest whitespace-normal break-words text-left flex-1 min-w-0">
                        {bugType ? getBugTypeDisplayLabel(bugType) : 'UNCONFIGURED'}
                    </span>
                    {errors?.bugs?.[index] && (
                        <span className="flex items-center gap-1 text-xs font-semibold text-red-500 uppercase tracking-widest">
                            <AlertCircle size={10} /> Has Errors
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {total > 1 && (
                        <span
                            role="button"
                            tabIndex={0}
                            onClick={e => { e.stopPropagation(); remove(index); }}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                        >
                            <Trash2 size={13} />
                        </span>
                    )}
                    {open
                        ? <ChevronUp size={14} className="text-violet-400" />
                        : <ChevronDown size={14} className="text-zinc-400" />}
                </div>
            </button>

            {open && (
                <div className="px-6 pb-5 pt-5 space-y-6 bg-black/10">
                    <div className="space-y-6">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 rounded text-xs font-semibold text-indigo-400 uppercase tracking-widest">Section 1</span>
                            <h4 className="text-xs font-semibold text-white uppercase tracking-widest">Overview</h4>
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
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div>
                                <label className={LBL}>Vulnerability Category</label>
                                <SearchCombobox
                                    placeholder="Search category..."
                                    options={VULNERABILITY_CATEGORIES}
                                    value={selectedCategory}
                                    onChange={(category) => {
                                        const nextType = selectedCategory === category ? selectedType : '';
                                        setValue(`bugs.${index}.bug_type_category`, category, {
                                            shouldDirty: true,
                                        });
                                        setValue(`bugs.${index}.bug_type`, buildBugTypeValue(category, nextType), {
                                            shouldDirty: true,
                                            shouldValidate: true,
                                        });
                                    }}
                                    icon={ShieldAlert}
                                    hasError={!!errors?.bugs?.[index]?.bug_type}
                                    emptyMessage="No categories found"
                                />
                            </div>
                            <div>
                                <label className={LBL}>Vulnerability Type</label>
                                <SearchCombobox
                                    placeholder={selectedCategory ? 'Search type...' : 'Select category first'}
                                    options={subtypeOptions}
                                    value={selectedType}
                                    onChange={(type) => {
                                        setValue(`bugs.${index}.bug_type_category`, selectedCategory, {
                                            shouldDirty: true,
                                        });
                                        setValue(`bugs.${index}.bug_type`, buildBugTypeValue(selectedCategory, type), {
                                            shouldDirty: true,
                                            shouldValidate: true,
                                        });
                                    }}
                                    icon={ShieldAlert}
                                    disabled={!selectedCategory}
                                    hasError={!!errors?.bugs?.[index]?.bug_type}
                                    emptyMessage="No vulnerability types found"
                                />
                                {!selectedCategory && (
                                    <p className="mt-2 ml-1 text-xs text-zinc-500">Select category first</p>
                                )}
                                <ErrorMsg message={errors?.bugs?.[index]?.bug_type?.message} />
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="block text-xs font-medium text-zinc-450 uppercase tracking-wider">Severity Level</label>
                                    {programDetail?.reward_config && severity && severity !== 'NONE' && (
                                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
                                            <span>Est. Bounty:</span>
                                            <span>
                                                {formatMoney(programDetail.reward_config[severity.toLowerCase()]?.[0] ?? 0)} – {formatMoney(programDetail.reward_config[severity.toLowerCase()]?.[1] ?? 0)}
                                            </span>
                                        </div>
                                    )}
                                </div>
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
                            <label className={LBL}>Summary</label>
                            <textarea
                                {...register(`bugs.${index}.bug_summary`)}
                                rows={2}
                                placeholder="A brief summary of the discovery."
                                className={F + " resize-none"}
                            />
                            <ErrorMsg message={errors?.bugs?.[index]?.bug_summary?.message} />
                        </div>
                    </div>
                    <div className="space-y-6 pt-6 border-t border-white/5">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-0.5 bg-violet-500/10 border border-violet-500/20 rounded text-xs font-semibold text-violet-400 uppercase tracking-widest">Section 2</span>
                            <h4 className="text-xs font-semibold text-white uppercase tracking-widest">Details & Evidence</h4>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className={LBL}>Description</label>
                                <WritePreview
                                    control={control}
                                    name={`bugs.${index}.bug_description`}
                                    rows={5}
                                    placeholder="Full technical explanation."
                                />
                            </div>
                            <div>
                                <label className={LBL}>Impact</label>
                                <textarea
                                    {...register(`bugs.${index}.impact`)}
                                    rows={3}
                                    placeholder="Potential consequences."
                                    className={F + " resize-none"}
                                />
                                <ErrorMsg message={errors?.bugs?.[index]?.impact?.message} />
                            </div>
                            <div>
                                <label className={LBL}>Fix Recommendation (Remediation)</label>
                                <WritePreview
                                    control={control}
                                    name={`bugs.${index}.recommendation`}
                                    rows={4}
                                    placeholder={"Describe the recommended fix, mitigation, validation, and rollout guidance.\n\n1. Validate input on the server side\n2. Parameterize database queries\n3. Add regression tests for malicious payloads"}
                                />
                            </div>
                            <div>
                                <label className={LBL}>Steps to Reproduce</label>
                                <WritePreview
                                    control={control}
                                    name={`bugs.${index}.reproduction_steps`}
                                    rows={5}
                                    placeholder={"1. Navigate to...\n2. Enter payload..."}
                                />
                            </div>
                            <div>
                                <label className={LBL}>Proof of Concept (PoC)</label>
                                <textarea
                                    {...register(`bugs.${index}.poc_details`)}
                                    rows={3}
                                    placeholder="Functional payloads, HTTP requests."
                                    className={F + " resize-none"}
                                />
                                <ErrorMsg message={errors?.bugs?.[index]?.poc_details?.message} />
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
    const { id: editReportId } = useParams();
    const location = useLocation();
    const [isLoading, setIsLoading] = useState(false);
    const [isDraftSaving, setIsDraftSaving] = useState(false);
    const [attachments, setAttachments] = useState([]);
    const [hasLocalDraft, setHasLocalDraft] = useState(false);
    const [submittedReportId, setSubmittedReportId] = useState(null);
    const [duplicateResults, setDuplicateResults] = useState(null);
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [duplicates, setDuplicates] = useState([]);
    const [submitErrorSummary, setSubmitErrorSummary] = useState('');
    const routeProgramId = location.state?.programId || '';

    const { register, control, handleSubmit, watch, reset, getValues, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(reportSchema),
        mode: 'onSubmit', // Only validate on submit
        reValidateMode: 'onChange',
        defaultValues: {
            program_id: routeProgramId,
            title: '',
            bugs: [{
                bug_type: '', bug_type_category: '', severity: 'MEDIUM', bug_summary: '', bug_description: '',
                reproduction_steps: '', poc_details: '', impact: '', recommendation: '',
                asset_identifier: '', asset_domain: '', vulnerable_parameter: '',
                cwe_type: '', endpoint_url: '',
            }],
        },
    });

    const { fields, append, remove } = useFieldArray({ control, name: 'bugs' });

    const watchedTitle = watch('title');
    const watchedProgramId = watch('program_id');

    useEffect(() => {
        if (routeProgramId && !editReportId) {
            setValue('program_id', routeProgramId, { shouldValidate: true, shouldDirty: false });
        }
    }, [editReportId, routeProgramId, setValue]);

    useEffect(() => {
        if (!watchedTitle || watchedTitle.length < 10 || !watchedProgramId) {
            setDuplicates([]);
            return;
        }

        const timer = setTimeout(async () => {
            try {
                const res = await reportsApi.checkDuplicate({ title: watchedTitle, program_id: watchedProgramId });
                setDuplicates(res.data || []);
            } catch (err) {
                console.error("Duplicate check failed", err);
            }
        }, 1000);

        return () => clearTimeout(timer);
    }, [watchedTitle, watchedProgramId]);

    // ── Fetch existing report if editing ──
    const { isLoading: isEditLoading } = useQuery({
        queryKey: ['report', editReportId],
        queryFn: () => reportsApi.get(editReportId).then(r => r.data),
        enabled: !!editReportId,
        onSuccess: (data) => {
            if (data.status !== 'DRAFT') {
                toast.error('You can only edit reports that are in DRAFT status.');
                navigate('/researcher/reports');
                return;
            }
            reset({
                program_id: data.program_id,
                title: data.title,
                bugs: data.bugs.map(b => ({
                    ...b,
                    bug_type_category: getBugTypeCategory(b),
                    severity: b.reported_severity || 'MEDIUM',
                })),
            });
        }
    });

    const { data: applicationState, isLoading: isAppsLoading } = useQuery({
        queryKey: ['reportSubmissionApplications'],
        queryFn: async () => {
            const res = await applicationsApi.myApplications();
            const all = res.data || [];
            return {
                all,
                active: all.filter(app => app.status === 'ACTIVE'),
                blocker: all.find(app => app.missing_step)?.missing_step,
                pendingEscrow: all.some(app => app.status === 'PENDING_ESCROW'),
                ndaRequired: all.some(app => app.status === 'ACCEPTED' && app.nda_status !== 'SIGNED'),
            };
        },
    });
    const applications = applicationState?.active || [];

    const selectedProgramId = watch('program_id');
    const { data: scopeData } = useQuery({
        queryKey: ['programScope', selectedProgramId],
        queryFn: () => programsApi.getScope(selectedProgramId).then(r => r.data),
        enabled: !!selectedProgramId,
        retry: false,
    });
    
    const { data: programDetail } = useQuery({
        queryKey: ['programDetail', selectedProgramId],
        queryFn: () => programsApi.get(selectedProgramId).then(r => r.data),
        enabled: !!selectedProgramId,
        retry: false,
    });

    const scopeAssets = (scopeData ?? [])
        .filter(s => s.is_in_scope)
        .map(s => ({ value: s.asset_identifier, label: s.asset_identifier }));

    // ── Local Draft Recovery ──
    useEffect(() => {
        const local = localStorage.getItem('cypher_report_draft_local');
        if (local && !editReportId) setHasLocalDraft(true);
    }, [editReportId]);

    const restoreLocalDraft = () => {
        const local = localStorage.getItem('cypher_report_draft_local');
        if (local) {
            try {
                reset(JSON.parse(local));
                setHasLocalDraft(false);
                toast.success('Progress restored from local draft');
            } catch (e) {
                toast.error('Failed to restore local draft');
            }
        }
    };

    // ── Auto-save to LocalStorage (debounced) ──
    useEffect(() => {
        const subscription = watch((value) => {
            if (!editReportId) {
                localStorage.setItem('cypher_report_draft_local', JSON.stringify(value));
            }
        });
        return () => subscription.unsubscribe();
    }, [watch, editReportId]);

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        const valid = files.filter(f => f.size <= 10 * 1024 * 1024);
        if (valid.length < files.length) toast.error('Some files exceed 10 MB and were skipped.');
        setAttachments(prev => [...prev, ...valid]);
    };

    const removeFile = (i) => setAttachments(prev => prev.filter((_, idx) => idx !== i));

    const addBug = () => append({
        bug_type: '', bug_type_category: '', severity: 'MEDIUM', bug_summary: '', bug_description: '',
        reproduction_steps: '', poc_details: '', impact: '', recommendation: '',
        asset_identifier: '', asset_domain: '', vulnerable_parameter: '',
        cwe_type: '', endpoint_url: '',
    });

    const prepareData = (data) => ({
        ...data,
        bugs: data.bugs.map(b => ({
            bug_type: b.bug_type,
            bug_summary: b.bug_summary,
            bug_description: b.bug_description,
            reproduction_steps: b.reproduction_steps,
            poc_details: b.poc_details,
            impact: b.impact,
            recommendation: b.recommendation,
            asset_identifier: b.asset_identifier,
            asset_domain: b.asset_domain,
            vulnerable_parameter: b.vulnerable_parameter,
            cwe_type: b.cwe_type,
            endpoint_url: b.endpoint_url,
            reported_severity: b.severity,
        }))
    });

    const onSaveDraft = async () => {
        const vals = getValues();
        if (!vals.program_id) { toast.error('Select a program to save draft'); return; }
        
        try {
            setIsDraftSaving(true);
            const payload = { ...prepareData(vals), is_draft: true };
            if (editReportId) {
                await reportsApi.update(editReportId, payload);
                toast.success('Draft updated on server');
            } else {
                const res = await reportsApi.create(payload);
                localStorage.removeItem('cypher_report_draft_local');
                toast.success('Draft saved to server');
                navigate(`/researcher/reports/edit/${res.data.report_id}`, { replace: true });
            }
            queryClient.invalidateQueries(['reports']);
        } catch (err) {
            toast.error('Failed to save draft to server');
        } finally {
            setIsDraftSaving(false);
        }
    };

    const onDeleteDraft = async () => {
        if (!editReportId) {
            localStorage.removeItem('cypher_report_draft_local');
            setHasLocalDraft(false);
            reset();
            toast.info('Local draft cleared');
            return;
        }
        if (!window.confirm('Are you sure you want to delete this draft?')) return;
        try {
            setIsLoading(true);
            await reportsApi.delete(editReportId);
            toast.success('Draft deleted');
            navigate('/researcher/reports');
        } catch (err) {
            toast.error('Failed to delete draft');
        } finally {
            setIsLoading(false);
        }
    };

    const onFormSubmit = async (data) => {
        try {
            setSubmitErrorSummary('');
            setIsLoading(true);
            let reportId = editReportId;
            const payload = { ...prepareData(data), is_draft: false };
            if (editReportId) {
                await reportsApi.update(editReportId, payload);
            } else {
                const res = await reportsApi.create(payload);
                reportId = res.data.report_id;
            }

            const failedAttachments = [];
            if (attachments.length > 0) {
                toast.info(`Uploading ${attachments.length} files…`);
                for (const file of attachments) {
                    try {
                        await reportsApi.uploadAttachment(reportId, file);
                    } catch {
                        failedAttachments.push(file.name);
                    }
                }
            }

            localStorage.removeItem('cypher_report_draft_local');
            if (failedAttachments.length > 0) {
                toast.warn(
                    failedAttachments.length === 1
                        ? `Report submitted, but attachment failed: ${failedAttachments[0]}`
                        : `Report submitted, but ${failedAttachments.length} attachments failed to upload.`
                );
            } else {
                toast.success('Report submitted successfully!');
            }
            setSubmittedReportId(reportId);
        } catch (err) {
            toast.error(err.userMessage ?? 'Failed to submit report.');
        } finally {
            setIsLoading(false);
        }
    };

    const getFirstErrorEntry = (value, path = '') => {
        if (!value || typeof value !== 'object') {
            return null;
        }

        if (typeof value.message === 'string' && value.message) {
            return { path, message: value.message };
        }

        if (Array.isArray(value)) {
            for (let index = 0; index < value.length; index += 1) {
                const result = getFirstErrorEntry(value[index], path ? `${path}.${index}` : `${index}`);
                if (result) return result;
            }
            return null;
        }

        for (const [key, nested] of Object.entries(value)) {
            const result = getFirstErrorEntry(nested, path ? `${path}.${key}` : key);
            if (result) return result;
        }

        return null;
    };

    const scrollToErrorField = (path) => {
        const field = document.querySelector(`[name="${path}"]`);
        if (field) {
            field.scrollIntoView({ behavior: 'smooth', block: 'center' });
            field.focus?.();
            return;
        }

        const bugMatch = path.match(/^bugs\.(\d+)/);
        if (bugMatch) {
            const bugHeader = document.querySelector(`[data-bug-card="${bugMatch[1]}"]`);
            bugHeader?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Polling for AI analysis (Duplicate detection)
    useEffect(() => {
        if (!submittedReportId) return;

        let attempts = 0;
        let pollTimer;

        const pollSimilar = async () => {
            try {
                const res = await reportsApi.getSimilar(submittedReportId);
                // similar_reports comes back as { similar_reports: [...] }
                const similar = res.data?.similar_reports || [];
                
                // If the AI found a duplicate with high score
                if (similar.length > 0) {
                    setDuplicateResults(similar);
                    return; // Stop polling
                }
            } catch (err) {
                console.error("Polling error:", err);
            }

            attempts++;
            if (attempts >= 5) {
                // Done polling, no duplicates found. Redirect normally.
                navigate('/researcher/reports');
            } else {
                pollTimer = setTimeout(pollSimilar, 2000);
            }
        };

        pollTimer = setTimeout(pollSimilar, 2000);

        return () => clearTimeout(pollTimer);
    }, [submittedReportId, navigate]);

    const onFormErrors = (errors) => {
        const firstError = getFirstErrorEntry(errors);
        const message = firstError?.message || 'Please check the form for errors.';
        setSubmitErrorSummary(message);
        toast.error(message);
        if (firstError?.path) {
            scrollToErrorField(firstError.path);
        }
        console.log('Form Errors:', errors);
    };

    const submitForm = handleSubmit(onFormSubmit, onFormErrors);

    if (isAppsLoading || isEditLoading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

    if (submittedReportId) {
        return (
            <div className="max-w-xl mx-auto mt-16 p-6 bg-[#0b0d14] border border-white/5 rounded-2xl text-center space-y-6">
                {!duplicateResults ? (
                    <div className="flex flex-col items-center py-10 space-y-4">
                        <Loader2 className="h-10 w-10 text-indigo-400 animate-spin" />
                        <h2 className="text-sm font-semibold text-white">Analyzing Report</h2>
                        <p className="text-xs text-zinc-450">Cypher AI is scanning for duplicates and assessing severity...</p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center py-6 space-y-5">
                        <div className="h-16 w-16 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center text-amber-400">
                            <ShieldAlert className="h-8 w-8" />
                        </div>
                        <h2 className="text-sm font-semibold text-amber-400">Duplicate Detected</h2>
                        <p className="text-sm text-gray-300 leading-relaxed max-w-md mx-auto">
                            Cypher AI found a very similar report already submitted to this program. Your report has been flagged for manual triage.
                        </p>
                        
                        <div className="w-full text-left bg-black/20 p-4 rounded-xl border border-white/5 space-y-2 mt-4">
                            <div className="text-xs font-semibold uppercase tracking-widest text-zinc-450">Similar Reports Found</div>
                            {duplicateResults.map((dup, idx) => (
                                <div key={idx} className="flex justify-between items-center text-sm">
                                    <span className="text-gray-300 font-mono text-xs">Bug #{dup.similar_bug_id.substring(0, 8)}</span>
                                    <span className="text-amber-400 font-semibold text-xs uppercase tracking-widest">{(dup.similarity_score * 100).toFixed(0)}% Match</span>
                                </div>
                            ))}
                        </div>

                        <button onClick={() => navigate('/researcher/reports')} className="btn btn-primary w-full flex items-center justify-center gap-2 text-xs mt-4">
                            View My Reports
                        </button>
                    </div>
                )}
            </div>
        );
    }

    if (!(applications?.length)) {
        const blockerText = applicationState?.blocker?.userMessage
            || (applicationState?.ndaRequired
                ? 'Sign your NDA before testing access can be granted.'
                : applicationState?.pendingEscrow
                    ? 'Your NDA is signed. The organization still needs to fund escrow before testing begins.'
                    : 'You need active program access before submitting a report.');
        return (
            <div className="max-w-xl mx-auto mt-16 p-6 bg-white/[0.02] border border-white/5 rounded-2xl text-center">
                <AlertCircle className="h-12 w-12 text-amber-400 mx-auto mb-5" />
                <h2 className="text-sm font-semibold text-white mb-2">No Active Authorizations</h2>
                <p className="text-sm text-zinc-450 mb-8">{blockerText}</p>
                <button onClick={() => navigate('/programs')} className="btn btn-primary flex items-center gap-2 text-xs mx-auto">
                    Browse Programs
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-[1400px] mx-auto pb-20">
            {hasLocalDraft && (
                <motion.div 
                    initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
                    className="mb-6 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-between"
                >
                    <div className="flex items-center gap-3">
                        <History size={16} className="text-indigo-400" />
                        <span className="text-xs font-semibold text-white uppercase tracking-widest">Unsaved progress found from your last visit</span>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => { localStorage.removeItem('cypher_report_draft_local'); setHasLocalDraft(false); }} className="px-4 py-2 text-xs font-semibold text-zinc-400 uppercase tracking-widest hover:text-white transition-all">Discard</button>
                        <button onClick={restoreLocalDraft} className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-indigo-500/20">
                            <RotateCcw size={12} /> Restore
                        </button>
                    </div>
                </motion.div>
            )}

            <PageHeader
                title={editReportId ? "Edit Report Draft" : "Submit Vulnerability Report"}
                subtitle="Fill in report details and evidence. You can save your progress as a draft and continue later."
            />

            {submitErrorSummary && (
                <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-200">
                    <div className="flex items-start gap-3">
                        <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
                        <div>
                            <p className="font-semibold text-red-300">Report submission needs attention</p>
                            <p className="mt-1 text-red-200/90">{submitErrorSummary}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Duplicate Warning */}
            <AnimatePresence>
                {duplicates.length > 0 && (
                    <motion.div
                        initial={{ height: 0, opacity: 0, marginBottom: 0 }}
                        animate={{ height: 'auto', opacity: 1, marginBottom: 32 }}
                        exit={{ height: 0, opacity: 0, marginBottom: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="p-5 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-4">
                            <div className="h-10 w-10 bg-amber-500/20 rounded-xl flex items-center justify-center text-amber-400 shrink-0">
                                <AlertCircle size={20} />
                            </div>
                            <div className="flex-1">
                                <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-tight">Potential Duplicates Detected</h4>
                                <p className="text-xs text-amber-200/50 mt-1">We found similar bugs in this program. Check if your finding is truly unique.</p>
                                <div className="mt-4 space-y-2">
                                    {duplicates.map(d => (
                                        <div key={d.bug_id} className="flex items-center justify-between p-3 bg-black/40 rounded-2xl border border-white/5">
                                            <span className="text-xs font-mono text-zinc-400 uppercase truncate pr-4">{d.bug_title}</span>
                                            <span className="text-xs font-semibold px-2 py-1 rounded-lg bg-white/5 text-zinc-500 border border-white/5 shrink-0 uppercase">{d.status}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <form
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    submitForm();
                }}
            >
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
                    <div className="lg:col-span-2 flex flex-col gap-4 lg:sticky lg:top-6">
                        <Card icon={FileText} title="Report Details" accent="indigo" allowOverflow>
                            <div className="space-y-4">
                                <div>
                                    <label className={LBL}>Target Program</label>
                                    <Controller
                                        control={control}
                                        name="program_id"
                                        render={({ field }) => (
                                            <PremiumDropdown
                                                placeholder="— Choose the program —"
                                                options={applications.map(app => ({
                                                    value: app.program_id,
                                                    label: app.program_title || 'Untitled Program'
                                                }))}
                                                value={field.value}
                                                onChange={field.onChange}
                                                icon={Bug}
                                                disabled={!!editReportId}
                                                hasError={!!errors.program_id}
                                            />
                                        )}
                                    />
                                    <ErrorMsg message={errors.program_id?.message} />
                                </div>
                                <div>
                                    <label className={LBL}>Report Title</label>
                                    <input {...register('title')} className={F} placeholder="e.g. SQL Injection in /api/users" />
                                    <ErrorMsg message={errors.title?.message} />
                                </div>
                            </div>
                        </Card>

                        <Card icon={Paperclip} title={`Attachments · ${attachments.length}`} accent="emerald">
                            <div className="space-y-3">
                                <label className="flex flex-col items-center gap-3 p-6 border-2 border-dashed border-white/10 rounded-2xl bg-white/[0.015] hover:bg-white/[0.03] transition-all cursor-pointer group">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Upload size={16} className="text-emerald-400" />
                                    </div>
                                    <div className="text-center text-xs font-semibold uppercase tracking-widest text-zinc-400">Drop or click to attach (Max 10MB)</div>
                                    <input type="file" multiple onChange={handleFileChange} className="hidden" accept="image/png,image/jpeg,image/gif,application/pdf,video/mp4" />
                                </label>
                                {attachments.length > 0 && (
                                    <ul className="space-y-1.5">
                                        {attachments.map((file, i) => (
                                            <li key={i} className="flex items-center justify-between px-4 py-2.5 bg-emerald-500/5 border border-emerald-500/15 rounded-xl">
                                                <span className="text-xs font-mono text-emerald-300 truncate max-w-[150px]">{file.name}</span>
                                                <button type="button" onClick={() => removeFile(i)} className="text-zinc-400 hover:text-red-400"><X size={13} /></button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </Card>
                    </div>

                    <div className="lg:col-span-3 space-y-3">
                        <div className="flex items-center justify-between px-1">
                            <div className="flex items-center gap-3">
                                <Bug size={14} className="text-violet-400" />
                                <span className="text-xs font-semibold text-white uppercase tracking-widest">Vulnerabilities</span>
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-violet-400 bg-violet-500/10 border border-violet-500/20 uppercase tracking-widest">{fields.length}</span>
                            </div>
                            <button type="button" onClick={addBug} className="flex items-center gap-1.5 px-4 py-2 bg-violet-500/10 border border-violet-500/20 text-violet-400 rounded-xl text-xs font-semibold uppercase tracking-widest hover:bg-violet-500/20 transition-all">
                                <Plus size={12} /> Add Bug
                            </button>
                        </div>
                        {fields.map((field, index) => (
                            <BugCard key={field.id} index={index} control={control} register={register} remove={remove} errors={errors} total={fields.length} scopeAssets={scopeAssets} programDetail={programDetail} setValue={setValue} />
                        ))}
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mt-8 pt-6 border-t border-white/5">
                    <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => {
                            setSubmitErrorSummary('');
                            submitForm();
                        }}
                        className="btn btn-primary flex-1 flex items-center justify-center gap-2 text-xs disabled:opacity-50"
                    >
                        {isLoading ? <Loader2 className="animate-spin h-4 w-4" /> : <ShieldAlert size={14} />}
                        {editReportId ? 'Submit Final Report' : 'Submit Report'}
                    </button>

                    <button type="button" onClick={onSaveDraft} disabled={isDraftSaving} className="btn btn-secondary sm:w-44 flex items-center justify-center gap-2 text-xs text-indigo-400">
                        {isDraftSaving ? <Loader2 className="animate-spin h-4 w-4" /> : <Save size={14} />}
                        Save Draft
                    </button>

                    <button type="button" onClick={onDeleteDraft} disabled={isLoading} className="btn btn-danger sm:w-44 flex items-center justify-center gap-2 text-xs">
                        <Trash2 size={14} />
                        {editReportId ? 'Delete Draft' : 'Clear Form'}
                    </button>
                </div>
            </form>
        </div>
    );
}
