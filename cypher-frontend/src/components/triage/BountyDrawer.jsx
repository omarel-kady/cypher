import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, AlertTriangle, XCircle, CheckCircle, DollarSign, X, Copy } from 'lucide-react';

const SEVERITY_LEVELS = [
    { value: 'NONE', label: 'None', color: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20' },
    { value: 'LOW', label: 'Low', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
    { value: 'MEDIUM', label: 'Medium', color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
    { value: 'HIGH', label: 'High', color: 'text-orange-400 bg-orange-500/10 border-orange-500/20' },
    { value: 'CRITICAL', label: 'Critical', color: 'text-red-400 bg-red-500/10 border-red-500/20' }
];

export function BountyDrawer({ 
    isOpen, 
    onClose, 
    bug, 
    bugIndex,
    rewardConfig,
    onReviewBug,
    isSubmitting,
    triageInfo,
    hasWrite
}) {
    const [selectedSeverity, setSelectedSeverity] = useState(bug?.final_severity || bug?.reported_severity || 'NONE');
    const [cvssScore, setCvssScore] = useState(bug?.final_cvss_score || triageInfo?.consensus_engine?.cvss || '0.0');
    const [bountyAmount, setBountyAmount] = useState(bug?.final_bounty_amount || '0');
    const [comment, setComment] = useState('');

    // Reset state when bug changes or drawer opens
    useEffect(() => {
        if (isOpen && bug) {
            setSelectedSeverity(bug.final_severity || bug.reported_severity || 'NONE');
            setCvssScore(bug.final_cvss_score || triageInfo?.consensus_engine?.cvss || '0.0');
            setComment('');
        }
    }, [isOpen, bug, triageInfo]);

    // Prevent background page from scrolling when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            document.documentElement.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
            document.documentElement.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
            document.documentElement.style.overflow = '';
        };
    }, [isOpen]);

    // Handle Bounty Range Logic
    const [bountyRange, setBountyRange] = useState({ min: 0, max: 0 });

    useEffect(() => {
        if (!rewardConfig) return;
        
        let min = 0;
        let max = 0;
        
        switch (selectedSeverity) {
            case 'LOW':
                min = rewardConfig.low_bounty_min;
                max = rewardConfig.low_bounty_max;
                break;
            case 'MEDIUM':
                min = rewardConfig.medium_bounty_min;
                max = rewardConfig.medium_bounty_max;
                break;
            case 'HIGH':
                min = rewardConfig.high_bounty_min;
                max = rewardConfig.high_bounty_max;
                break;
            case 'CRITICAL':
                min = rewardConfig.critical_bounty_min;
                max = rewardConfig.critical_bounty_max;
                break;
            default:
                min = 0;
                max = 0;
        }

        setBountyRange({ min, max });

        // Auto-clamp current bounty amount to new range
        const currentAmount = parseFloat(bountyAmount) || 0;
        if (selectedSeverity === 'NONE') {
            setBountyAmount('0');
        } else if (currentAmount < min) {
            setBountyAmount(min.toString());
        } else if (currentAmount > max) {
            setBountyAmount(max.toString());
        }
    }, [selectedSeverity, rewardConfig]);


    const handleSubmit = (action) => {
        onReviewBug(action, {
            final_severity: selectedSeverity,
            final_cvss_score: parseFloat(cvssScore),
            final_bounty_amount: parseFloat(bountyAmount),
            comment: comment
        });
        onClose();
    };

    if (!isOpen || !bug) return null;

    return createPortal(
        <AnimatePresence>
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                onClick={onClose}
            >
                <motion.div 
                    initial={{ scale: 0.95, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 20 }}
                    onClick={e => e.stopPropagation()}
                    className="w-full max-w-2xl bg-[#0d1017] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-5 py-3 border-b border-white/5 bg-[#111620]">
                        <div className="flex items-center gap-3">
                            <div className="h-7 w-7 rounded-lg bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                                <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                            </div>
                            <div>
                                <h3 className="text-white font-semibold text-xs uppercase tracking-wider">Decision & Bounty</h3>
                                <p className="text-[10px] text-zinc-500 font-mono mt-0.5">BUG #{bugIndex + 1} — {bug.bug_type}</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-4 overflow-y-auto space-y-4">
                        
                        {/* Write Permission Warning */}
                        {!hasWrite && (
                            <div className="text-[11px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-2.5 font-semibold leading-relaxed">
                                You do not have write permissions to review this bug. All actions are in read-only mode.
                            </div>
                        )}
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* LEFT COLUMN */}
                            <div className="space-y-4">
                                {/* Reference Info */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-white/5 border border-white/5 rounded-xl p-2.5">
                                        <span className="text-[9px] uppercase text-zinc-500 font-bold tracking-widest block mb-0.5">Claimed</span>
                                        <span className={`text-xs font-semibold ${SEVERITY_LEVELS.find(s => s.value === bug.reported_severity)?.color.split(' ')[0] || 'text-zinc-400'}`}>
                                            {bug.reported_severity}
                                        </span>
                                    </div>
                                    <div className="bg-violet-500/5 border border-violet-500/10 rounded-xl p-2.5">
                                        <span className="text-[9px] uppercase text-violet-500/60 font-bold tracking-widest block mb-0.5">AI Suggest</span>
                                        <span className={`text-xs font-semibold text-violet-400`}>
                                            {triageInfo?.consensus_engine?.severity || 'PENDING'} ({triageInfo?.consensus_engine?.cvss || '0.0'})
                                        </span>
                                    </div>
                                </div>

                                {/* Severity Selection */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Final Severity</label>
                                    <div className="flex flex-wrap gap-1.5">
                                        {SEVERITY_LEVELS.map(level => (
                                            <button
                                                key={level.value}
                                                onClick={() => setSelectedSeverity(level.value)}
                                                disabled={!hasWrite}
                                                className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-lg border transition-all ${
                                                    selectedSeverity === level.value 
                                                        ? level.color + ' ring-1 ring-current' 
                                                        : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
                                                } disabled:opacity-50 disabled:cursor-not-allowed`}
                                            >
                                                {level.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* CVSS Input */}
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Final CVSS Score</label>
                                        <span className="text-xs font-mono text-white bg-white/5 px-2 py-0.5 rounded border border-white/10">{cvssScore}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0.0"
                                        max="10.0"
                                        step="0.1"
                                        value={cvssScore}
                                        disabled={!hasWrite}
                                        onChange={(e) => setCvssScore(e.target.value)}
                                        className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                    />
                                </div>
                            </div>

                            {/* RIGHT COLUMN */}
                            <div className="space-y-4">
                                {/* Bounty Selection */}
                                <div className="space-y-2.5 p-3.5 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h4 className="text-emerald-400 font-bold flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                                                <DollarSign className="h-3.5 w-3.5" /> Bounty Payout
                                            </h4>
                                            <p className="text-[10px] text-emerald-500/70 font-medium mt-0.5">
                                                {selectedSeverity === 'NONE' 
                                                    ? 'No bounty allowed for NONE severity.' 
                                                    : `Range: $${bountyRange.min} — $${bountyRange.max}`}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <span className="text-emerald-500 font-mono text-sm">$</span>
                                        </div>
                                        <input
                                            type="number"
                                            value={bountyAmount}
                                            onChange={(e) => setBountyAmount(e.target.value)}
                                            disabled={selectedSeverity === 'NONE' || !hasWrite}
                                            min={bountyRange.min}
                                            max={bountyRange.max}
                                            className="block w-full pl-7 pr-3 py-2 bg-black/40 border border-emerald-500/20 rounded-xl text-white font-mono text-lg font-semibold focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50 placeholder-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                            placeholder="0"
                                        />
                                    </div>
                                </div>

                                {/* Validation Notes */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Internal Validation Notes</label>
                                    <textarea
                                        value={comment}
                                        onChange={(e) => setComment(e.target.value)}
                                        disabled={!hasWrite}
                                        placeholder="Explain severity/bounty decision..."
                                        className="w-full h-[88px] bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs text-zinc-300 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 resize-none font-medium placeholder-zinc-700 disabled:opacity-50"
                                    />
                                </div>
                            </div>
                        </div>

                    </div>
                    
                    {/* Footer Actions */}
                    <div className="p-3 border-t border-white/5 bg-[#111620] grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <button
                            onClick={() => handleSubmit('REJECTED')}
                            disabled={isSubmitting || !hasWrite}
                            className="flex items-center justify-center gap-1.5 py-2.5 bg-zinc-500/10 hover:bg-zinc-500/20 text-zinc-400 border border-zinc-500/20 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all disabled:opacity-50"
                        >
                            <XCircle className="h-3.5 w-3.5" /> Invalid
                        </button>
                        <button
                            onClick={() => handleSubmit('NEEDS_INFO')}
                            disabled={isSubmitting || !hasWrite}
                            className="flex items-center justify-center gap-1.5 py-2.5 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-yellow-500/20 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all disabled:opacity-50"
                        >
                            <AlertTriangle className="h-3.5 w-3.5" /> Need Info
                        </button>
                        <button
                            onClick={() => handleSubmit('DUPLICATE')}
                            disabled={isSubmitting || !hasWrite}
                            className="flex items-center justify-center gap-1.5 py-2.5 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/20 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all disabled:opacity-50"
                        >
                            <Copy className="h-3.5 w-3.5" /> Duplicate
                        </button>
                        <button
                            onClick={() => handleSubmit('ACCEPTED')}
                            disabled={isSubmitting || !hasWrite}
                            className="flex items-center justify-center gap-1.5 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all disabled:opacity-50 shadow-[0_0_15px_rgba(16,185,129,0.1)]"
                        >
                            <CheckCircle className="h-3.5 w-3.5" /> Confirm
                        </button>
                    </div>

                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
}
