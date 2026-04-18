import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reportsApi, applicationsApi } from '../../../api';
import { PageHeader, LoadingSpinner } from '../../../components/common';
import { useForm, useFieldArray } from 'react-hook-form';
import { ShieldAlert, Plus, Trash2, Upload, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'react-toastify';

export default function SubmitReport() {
    const [isLoading, setIsLoading] = useState(false);
    const [attachments, setAttachments] = useState([]);
    const navigate = useNavigate();

    // Fetch approved applications to select program to report against
    const { data: applications, isLoading: isAppsLoading } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => {
            const res = await applicationsApi.myApplications();
            // Only ACTIVE state (NDA signed) allows testing
            return res.data.filter(app => app.status === 'ACTIVE');
        }
    });

    const { register, control, handleSubmit, watch, formState: { errors } } = useForm({
        defaultValues: {
            bugs: [
                { bug_type: 'XSS', severity: 'MEDIUM', description: '', steps_to_reproduce: '', asset_identifier: '' }
            ]
        }
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "bugs"
    });

    const handleFileChange = (e) => {
        const newFiles = Array.from(e.target.files);
        // Rough 10MB limit check
        const validFiles = newFiles.filter(f => f.size <= 10 * 1024 * 1024);
        if (validFiles.length < newFiles.length) {
            toast.error('Some files were ignored because they exceed the 10MB limit.');
        }
        setAttachments(prev => [...prev, ...validFiles]);
    };

    const removeFile = (index) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const onSubmit = async (data) => {
        if (!data.program_id) {
            toast.error('You must select a program to submit a report against.');
            return;
        }

        try {
            setIsLoading(true);

            const payload = {
                application_id: data.application_id, // We find it below
                title: data.title,
                status: 'SUBMITTED', // Auto-submit, no draft logic for now
                bugs: data.bugs
            };

            // Find the application ID for the selected program ID
            const app = applications.find(a => a.program_id === data.program_id);
            if (!app) throw new Error("Could not find active application for program");
            payload.application_id = app.application_id;

            const res = await reportsApi.create(payload);
            const reportId = res.data.report_id;

            // Upload attachments sequentially
            if (attachments.length > 0) {
                toast.info(`Uploading ${attachments.length} attachments...`);
                for (const file of attachments) {
                    await reportsApi.uploadAttachment(reportId, file);
                }
            }

            toast.success('Vulnerability report submitted successfully.');
            navigate('/researcher/reports');
        } catch (err) {
            toast.error(err.userMessage || 'Failed to submit report');
        } finally {
            setIsLoading(false);
        }
    };

    if (isAppsLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const activePrograms = applications || [];

    if (activePrograms.length === 0) {
        return (
            <div className="card p-8 text-center max-w-2xl mx-auto mt-12">
                <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-white mb-2">No Active Authorizations</h2>
                <p className="text-gray-400 mb-6">You must have an approved application (NDA signed) to submit a vulnerability report.</p>
                <button onClick={() => navigate('/programs')} className="btn-primary">Find Programs</button>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto pb-12">
            <PageHeader
                title="Submit Vulnerability Report"
                subtitle="Report one or more related bugs found during your testing session."
            />

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

                {/* Core Report Info */}
                <div className="card p-6 sm:p-8 rounded-[32px] border border-white/5 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[80px] pointer-events-none" />
                    <h3 className="text-lg font-black text-white border-b border-white/5 pb-4 mb-6 uppercase tracking-tighter">Report Parameters</h3>

                    <div className="space-y-6 relative z-10">
                        <div>
                            <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-2 px-1">Authorized Target Vector</label>
                            <div className="relative group/select">
                                <select 
                                    {...register('program_id', { required: 'Target vector selection required' })} 
                                    className="w-full bg-black/40 border border-white/5 rounded-2xl pl-6 pr-12 py-4 text-xs text-white font-black outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer shadow-2xl hover:bg-black/60"
                                >
                                    <option value="" className="bg-[#111214]">SELECT_AUTHORIZED_PROGRAM</option>
                                    {activePrograms.map(app => (
                                        <option key={app.program_id} value={app.program_id} className="bg-[#111214]">
                                            PRTCL_{app.program_id.substring(0, 12).toUpperCase()}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {errors.program_id && <p className="mt-2 text-[10px] font-black text-red-500 uppercase tracking-widest px-2">{errors.program_id.message}</p>}
                        </div>

                        <div>
                            <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-2 px-1">Operational Title</label>
                            <input 
                                {...register('title', { required: 'Tactical title required' })} 
                                className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-xs text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder:text-gray-700" 
                                placeholder="E.G. UNAUTHORIZED_DATA_EXFILTRATION_VIA_API_V1" 
                            />
                            {errors.title && <p className="mt-2 text-[10px] font-black text-red-500 uppercase tracking-widest px-2">{errors.title.message}</p>}
                        </div>
                    </div>
                </div>

                {/* Bug Array */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium text-white">Reported Bugs</h3>
                        <button
                            type="button"
                            onClick={() => append({ bug_type: 'XSS', severity: 'MEDIUM', description: '', steps_to_reproduce: '', asset_identifier: '' })}
                            className="btn-secondary py-1.5 text-xs"
                        >
                            <Plus className="h-3 w-3 mr-1" /> Add Bug
                        </button>
                    </div>

                    {fields.map((field, index) => (
                        <div key={field.id} className="card p-6 sm:p-8 border border-white/5 rounded-[32px] relative group hover:border-indigo-500/20 transition-all bg-[#0d0e10]">
                            {index > 0 && (
                                <button
                                    type="button"
                                    onClick={() => remove(index)}
                                    className="absolute top-6 right-6 p-2 text-gray-700 hover:text-red-500 transition-colors bg-white/5 rounded-xl border border-white/5"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            )}

                            <h4 className="text-xs font-black text-indigo-400 mb-8 flex items-center gap-3 uppercase tracking-widest italic">
                                <ShieldAlert className="h-5 w-5" /> Vulnerability_Node_{index + 1}
                            </h4>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                                <div>
                                    <label className="block text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2 px-1">Target Asset ID</label>
                                    <input {...register(`bugs.${index}.asset_identifier`, { required: true })} className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-xs text-white font-mono outline-none focus:border-indigo-500/50 transition-all" placeholder="ERI-GATEWAY-01 / API_ENDPOINT" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2 px-1">Class</label>
                                        <select {...register(`bugs.${index}.bug_type`)} className="w-full bg-black/40 border border-white/5 rounded-2xl px-4 py-4 text-[10px] text-white font-black uppercase outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer">
                                            <option value="SQLI">SQL_INJECTION</option>
                                            <option value="XSS">XSS_INJECTION</option>
                                            <option value="IDOR">IDOR_ACCESS</option>
                                            <option value="CSRF">CSRF_VECTOR</option>
                                            <option value="SSRF">SSRF_LEAK</option>
                                            <option value="RCE">RCE_EXECUTION</option>
                                            <option value="BUSINESS_LOGIC">LOGIC_FAILURE</option>
                                            <option value="INFO_DISCLOSURE">INTEL_LEAK</option>
                                            <option value="OTHER">UNCLASSIFIED</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2 px-1">Priority</label>
                                        <select {...register(`bugs.${index}.severity`)} className="w-full bg-black/40 border border-white/5 rounded-2xl px-4 py-4 text-[10px] text-white font-black uppercase outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer">
                                            <option value="NONE">INFORMATIONAL</option>
                                            <option value="LOW">LOW_PRIORITY</option>
                                            <option value="MEDIUM">MEDIUM_PRIORITY</option>
                                            <option value="HIGH">HIGH_PRIORITY</option>
                                            <option value="CRITICAL">CRITICAL_THREAT</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2 px-1">CWE Linkage <span className="text-gray-800 lowercase">(optional)</span></label>
                                        <input {...register(`bugs.${index}.cwe_type`)} className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-xs text-white font-mono outline-none focus:border-indigo-500/50 transition-all" placeholder="CWE-79" />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2 px-1">Verification URL <span className="text-gray-800 lowercase">(optional)</span></label>
                                        <input {...register(`bugs.${index}.endpoint_url`)} className="w-full bg-black/40 border border-white/5 rounded-2xl px-6 py-4 text-xs text-white font-mono outline-none focus:border-indigo-500/50 transition-all" placeholder="HTTPS://TARGET.SEC/API/..." type="url" />
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-2 px-1">Intelligence_Summary</label>
                                    <textarea {...register(`bugs.${index}.description`, { required: true })} rows={3} className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 text-xs text-gray-400 font-mono outline-none focus:border-indigo-500/50 transition-all leading-relaxed" placeholder="DOCUMENT_THE_THREAT_HERE..."></textarea>
                                </div>
                                <div className="space-y-4">
                                    <label className="block text-[10px] font-black text-indigo-400/60 uppercase tracking-widest mb-2 px-1">Execution_Log</label>
                                    <textarea {...register(`bugs.${index}.steps_to_reproduce`, { required: true })} rows={4} className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 text-xs text-gray-400 font-mono outline-none focus:border-indigo-500/50 transition-all leading-relaxed" placeholder="1. INITIALIZE_SESSION\n2. INTERCEPT_TELEMETRY\n3. ALTER_PAYLOAD"></textarea>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Attachments */}
                <div className="card p-6">
                    <h3 className="text-lg font-medium text-white border-b border-gray-800 pb-2 mb-4">Proof of Concept (PoC) Attachments</h3>

                    <div className="border-2 border-dashed border-gray-700 rounded-lg p-8 text-center bg-gray-800/20 hover:bg-gray-800/40 transition-colors">
                        <Upload className="h-8 w-8 text-gray-500 mx-auto mb-3" />
                        <p className="text-sm text-gray-300 font-medium mb-1">Click to upload or drag and drop</p>
                        <p className="text-xs text-gray-500 mb-4">JPEG, PNG, PDF, or MP4 (Max 10MB per file)</p>
                        <label className="btn-secondary cursor-pointer relative">
                            <span>Select Files</span>
                            <input
                                type="file"
                                multiple
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                accept="image/jpeg,image/png,application/pdf,video/mp4"
                            />
                        </label>
                    </div>

                    {attachments.length > 0 && (
                        <div className="mt-4 space-y-2">
                            <h4 className="text-sm font-medium text-gray-300">Selected Files:</h4>
                            <ul className="space-y-2">
                                {attachments.map((file, idx) => (
                                    <li key={idx} className="flex justify-between items-center bg-gray-800 px-3 py-2 rounded text-sm text-gray-300 font-mono">
                                        <span className="truncate mr-4">{file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                                        <button type="button" onClick={() => removeFile(idx)} className="text-red-400 hover:text-red-300">
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
                    <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
                    <button type="submit" disabled={isLoading} className="btn-primary px-8">
                        {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Submit Report'}
                    </button>
                </div>
            </form>
        </div>
    );
}
