import React from 'react';
import { motion } from 'framer-motion';
import { FileText, Bot, Shield, MessageSquare, Target } from 'lucide-react';

const TABS = [
    { id: 'intel', label: 'Intel', icon: FileText, color: 'text-indigo-400', activeBg: 'bg-indigo-500/10 border-indigo-500/30' },
    { id: 'ai', label: 'AI Engine', icon: Bot, color: 'text-violet-400', activeBg: 'bg-violet-500/10 border-violet-500/30' },
    { id: 'security', label: 'Security', icon: Shield, color: 'text-cyan-400', activeBg: 'bg-cyan-500/10 border-cyan-500/30' },
    { id: 'comms', label: 'Comms', icon: MessageSquare, color: 'text-emerald-400', activeBg: 'bg-emerald-500/10 border-emerald-500/30' },
    { id: 'decision', label: 'Decision', icon: Target, color: 'text-amber-400', activeBg: 'bg-amber-500/10 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.1)]' },
];

export function TabRail({ activeTab, setActiveTab }) {
    return (
        <div className="sticky top-4 z-40 bg-[#111214]/80 backdrop-blur-md border border-white/10 rounded-[24px] p-2 flex items-center justify-between overflow-x-auto shadow-2xl">
            <div className="flex items-center gap-2 min-w-max">
                {TABS.map(tab => {
                    const isActive = activeTab === tab.id;
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`relative px-4 py-2.5 rounded-[16px] flex items-center gap-2.5 text-sm font-semibold uppercase tracking-wider transition-all duration-300 border ${
                                isActive 
                                    ? `${tab.activeBg} ${tab.color}` 
                                    : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
                            }`}
                        >
                            <Icon className={`h-4 w-4 ${isActive ? tab.color : 'opacity-70'}`} />
                            {tab.label}
                            {isActive && (
                                <motion.div
                                    layoutId="activeTabRailIndicator"
                                    className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-8 h-1 rounded-t-full"
                                    style={{ backgroundColor: 'currentColor' }}
                                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
