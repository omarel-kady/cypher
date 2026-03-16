import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { programsApi } from '../../../api';
import { PageHeader } from '../../../components/common';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

export default function CreateProgram() {
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const { register, handleSubmit, formState: { errors } } = useForm({
        defaultValues: {
            visibility: 'PUBLIC',
            reward_config: {
                low_bounty_min: 50, low_bounty_max: 200,
                medium_bounty_min: 200, medium_bounty_max: 500,
                high_bounty_min: 500, high_bounty_max: 1000,
                critical_bounty_min: 1000, critical_bounty_max: 5000,
            }
        }
    });

    const onSubmit = async (data) => {
        try {
            setIsLoading(true);

            // Fix types for reward_config numbers
            const payload = {
                title: data.title,
                description: data.description,
                visibility: data.visibility,
                reward_config: {
                    low_bounty_min: Number(data.reward_config.low_bounty_min),
                    low_bounty_max: Number(data.reward_config.low_bounty_max),
                    medium_bounty_min: Number(data.reward_config.medium_bounty_min),
                    medium_bounty_max: Number(data.reward_config.medium_bounty_max),
                    high_bounty_min: Number(data.reward_config.high_bounty_min),
                    high_bounty_max: Number(data.reward_config.high_bounty_max),
                    critical_bounty_min: Number(data.reward_config.critical_bounty_min),
                    critical_bounty_max: Number(data.reward_config.critical_bounty_max),
                }
            };

            const res = await programsApi.create(payload);
            toast.success('Program created successfully (Draft)');
            navigate(`/org/programs/${res.data.program_id}`);
        } catch (err) {
            toast.error(err.userMessage || 'Failed to create program');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto">
            <PageHeader
                title="Create New Program"
                subtitle="Define the scope and rules for your new bug bounty program"
            />

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

                {/* Core Details */}
                <div className="card p-6 space-y-4">
                    <h3 className="text-lg font-medium text-white border-b border-gray-800 pb-2">Program Details</h3>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Title</label>
                        <input {...register('title', { required: 'Title is required' })} className="input" placeholder="e.g. Acme Corp Main Web App" />
                        {errors.title && <p className="mt-1 text-sm text-red-500">{errors.title.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Description & Rules</label>
                        <textarea {...register('description')} rows={5} className="input font-mono text-sm" placeholder="Provide program rules, acceptable testing methods, etc. (Markdown supported)"></textarea>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Visibility</label>
                        <select {...register('visibility')} className="input">
                            <option value="PUBLIC">Public (Visible to all researchers)</option>
                            <option value="PRIVATE">Private (Invite only)</option>
                        </select>
                        <p className="mt-1.5 text-xs text-gray-500">
                            Private programs are hidden from the directory. After creating, open the program to invite specific researchers by email.
                        </p>
                    </div>
                </div>

                {/* Reward Configuration */}
                <div className="card p-6 space-y-4">
                    <h3 className="text-lg font-medium text-white border-b border-gray-800 pb-2">Bounty Configuration (USD)</h3>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-blue-400">Low Severity</label>
                            <div className="flex gap-2 items-center">
                                <input type="number" {...register('reward_config.low_bounty_min')} className="input py-1 px-2" placeholder="Min" />
                                <span className="text-gray-500">-</span>
                                <input type="number" {...register('reward_config.low_bounty_max')} className="input py-1 px-2" placeholder="Max" />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-yellow-400">Medium Severity</label>
                            <div className="flex gap-2 items-center">
                                <input type="number" {...register('reward_config.medium_bounty_min')} className="input py-1 px-2" placeholder="Min" />
                                <span className="text-gray-500">-</span>
                                <input type="number" {...register('reward_config.medium_bounty_max')} className="input py-1 px-2" placeholder="Max" />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-orange-400">High Severity</label>
                            <div className="flex gap-2 items-center">
                                <input type="number" {...register('reward_config.high_bounty_min')} className="input py-1 px-2" placeholder="Min" />
                                <span className="text-gray-500">-</span>
                                <input type="number" {...register('reward_config.high_bounty_max')} className="input py-1 px-2" placeholder="Max" />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-xs font-semibold text-red-500">Critical Severity</label>
                            <div className="flex gap-2 items-center">
                                <input type="number" {...register('reward_config.critical_bounty_min')} className="input py-1 px-2" placeholder="Min" />
                                <span className="text-gray-500">-</span>
                                <input type="number" {...register('reward_config.critical_bounty_max')} className="input py-1 px-2" placeholder="Max" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-3">
                    <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
                    <button type="submit" disabled={isLoading} className="btn-primary">
                        {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Create Program'}
                    </button>
                </div>
            </form>
        </div>
    );
}
