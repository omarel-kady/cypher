import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, Shield, Zap, AlertCircle, Loader2, ChevronRight, Fingerprint, Lock } from 'lucide-react';
import { demoApi } from '../../api';
import GridScan from '../../components/animation/GridScan';
import DecryptedText from '../../components/DecryptedText';
import PublicLayout from '../../layouts/PublicLayout';
import useSEO from '../../utils/useSEO';

const MotionDiv = motion.div;

const CypherAIDemo = () => {
    useSEO({
        title: 'AI Security Scanner & Triage Demo | Cypher',
        description: "Demo Cypher's AI powered security intelligence scanner and triage system. Automate vulnerability detection, severity analysis, and triage workflows.",
        keywords: 'AI security scanner, AI vulnerability detection, automated security risk assessment, AI powered security intelligence, Cypher, security vulnerability scanner'
    });

    const [logs, setLogs] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [attempts, setAttempts] = useState(3);
    const [showBreachAlert, setShowBreachAlert] = useState(false);
    const [bootComplete, setBootComplete] = useState(false);
    const logEndRef = useRef(null);
    const terminalInputRef = useRef(null);

    // Initial boot sequence
    useEffect(() => {
        const sequence = [
            { text: "Initializing Cypher AI...", delay: 500 },
            { text: "Loading security modules...", delay: 1200 },
            { text: "System ready.", delay: 2000, final: true }
        ];

        sequence.forEach((step) => {
            setTimeout(() => {
                setLogs(prev => [...prev, { text: step.text, type: 'system' }]);
                if (step.final) setBootComplete(true);
            }, step.delay);
        });

        // Load attempts from localStorage
        const storedAttempts = localStorage.getItem('cypher_demo_attempts');
        if (storedAttempts !== null) {
            setAttempts(parseInt(storedAttempts));
        }
    }, []);

    // Auto-scroll logs
    useEffect(() => {
        logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    const addLog = (text, type = 'info') => {
        setLogs(prev => [...prev, { text, type, timestamp: new Date().toLocaleTimeString() }]);
    };

    const handleAnalyze = async () => {
        if (!inputValue.trim() || attempts <= 0 || isAnalyzing) return;

        const currentAttempts = attempts - 1;
        setAttempts(currentAttempts);
        localStorage.setItem('cypher_demo_attempts', currentAttempts.toString());

        setIsAnalyzing(true);
        addLog(`> Analyzing vulnerability: ${inputValue}`, 'user');
        setInputValue('');

        const processSteps = [
            "Parsing input vectors...",
            "Checking pattern signatures...",
            "Engaging neural analysis engine...",
            "Cross-referencing global threat database..."
        ];

        for (const step of processSteps) {
            addLog(step, 'processing');
            await new Promise(r => setTimeout(r, 800));
        }

        try {
            const res = await demoApi.analyze({ description: inputValue });
            const { findings } = res.data;

            addLog("Analysis complete. Found relevant risk vectors:", 'success');
            
            findings.forEach(f => {
                addLog(`[${f.severity}] ${f.type}: ${f.description} (Confidence: ${(f.confidence * 100).toFixed(1)}%)`, 'finding');
            });

            // Trigger Breach Alert
            setTimeout(() => {
                setShowBreachAlert(true);
                addLog("CRITICAL: UNRECOGNIZED PATTERN DETECTED. SYSTEM INTEGRITY COMPROMISED.", 'error');
            }, 1000);

        } catch {
            addLog("Error: Neural link disrupted. Please try again.", 'error');
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <PublicLayout>
            <div className="relative text-indigo-100 font-mono overflow-hidden">
            <GridScan />

            <div className="relative z-10 max-w-5xl mx-auto px-6 py-20">
                <MotionDiv 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-12 text-center"
                >
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-widest mb-6">
                        <Fingerprint size={14} />
                        Cypher Intelligence Sandbox
                    </div>
                    <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 tracking-tight font-space">
                        Cypher AI <span className="text-indigo-500">Terminal</span>
                    </h1>
                    <p className="text-indigo-300/60 max-w-2xl mx-auto text-lg font-space">
                        Experience the power of our vulnerability analysis engine. Input a threat description below to begin neural processing.
                    </p>
                </MotionDiv>

                {/* Terminal Window */}
                <MotionDiv 
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="relative bg-black/80 border border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl"
                >
                    {/* Terminal Header */}
                    <div className="flex items-center justify-between px-6 py-4 bg-white/5 border-b border-white/5">
                        <div className="flex items-center gap-4">
                            <div className="flex gap-1.5">
                                <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/40" />
                                <div className="w-3 h-3 rounded-full bg-amber-500/20 border border-amber-500/40" />
                                <div className="w-3 h-3 rounded-full bg-emerald-500/20 border border-emerald-500/40" />
                            </div>
                            <span className="text-xs font-bold text-indigo-400/60 uppercase tracking-widest flex items-center gap-2">
                                <Terminal size={14} />
                                cypher@ai:~/analysis
                            </span>
                        </div>
                        <div className="text-[10px] font-bold text-indigo-500/40 uppercase tracking-widest">
                            Attempts Remaining: {attempts}
                        </div>
                    </div>

                    {/* Log Display */}
                    <div className="h-[400px] overflow-y-auto p-6 space-y-2 custom-scrollbar">
                        {logs.map((log, i) => (
                            <MotionDiv 
                                key={i}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                className={`flex items-start gap-3 text-sm ${
                                    log.type === 'system' ? 'text-indigo-400/80 font-bold' :
                                    log.type === 'user' ? 'text-white' :
                                    log.type === 'processing' ? 'text-indigo-300/40 italic' :
                                    log.type === 'success' ? 'text-emerald-400 font-bold' :
                                    log.type === 'finding' ? 'text-indigo-200 pl-4 border-l border-indigo-500/20' :
                                    log.type === 'error' ? 'text-red-400 font-bold animate-pulse' :
                                    'text-indigo-300/60'
                                }`}
                            >
                                <span className="opacity-30 shrink-0 select-none">[{log.timestamp || '--:--:--'}]</span>
                                <span>{log.text}</span>
                            </MotionDiv>
                        ))}
                        <div ref={logEndRef} />
                    </div>

                    {/* Input Section */}
                    <div className="p-6 bg-white/[0.02] border-t border-white/5">
                        {attempts > 0 ? (
                            <div className="flex items-center gap-4">
                                <span className="text-indigo-500 font-bold shrink-0">cypher@ai:~$</span>
                                <input 
                                    ref={terminalInputRef}
                                    type="text"
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                                    disabled={!bootComplete || isAnalyzing}
                                    placeholder={bootComplete ? "Enter vulnerability description..." : "System initializing..."}
                                    className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-indigo-500/30 font-mono"
                                />
                                <button
                                    onClick={handleAnalyze}
                                    disabled={!bootComplete || isAnalyzing || !inputValue.trim()}
                                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/20"
                                >
                                    {isAnalyzing ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                                    Analyze
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center gap-3 text-red-400 py-2">
                                <Lock size={16} />
                                <span className="text-sm font-bold uppercase tracking-widest">System Access Denied: 0 attempts remaining</span>
                            </div>
                        )}
                    </div>
                </MotionDiv>

                {/* Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
                    {[
                        { icon: Shield, title: "Neural Scanning", desc: "Advanced pattern recognition across millions of bug vectors." },
                        { icon: Zap, title: "Instant Feedback", desc: "Real-time severity prediction and remediation steps." },
                        { icon: AlertCircle, title: "Global Context", desc: "Anonymized intelligence from the entire Cypher ecosystem." }
                    ].map((item, i) => (
                        <MotionDiv 
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 * i }}
                            className="p-6 bg-white/[0.03] border border-white/5 rounded-2xl"
                        >
                            <item.icon size={24} className="text-indigo-500 mb-4" />
                            <h3 className="text-white font-bold mb-2 uppercase tracking-wider text-sm">{item.title}</h3>
                            <p className="text-indigo-300/40 text-xs leading-relaxed">{item.desc}</p>
                        </MotionDiv>
                    ))}
                </div>
            </div>

            {/* Breach Alert Overlay */}
            <AnimatePresence>
                {showBreachAlert && (
                    <MotionDiv 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-md bg-red-950/20"
                    >
                        <MotionDiv 
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="bg-black border-2 border-red-500 rounded-3xl p-10 max-w-lg text-center shadow-[0_0_50px_rgba(239,68,68,0.3)]"
                        >
                            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center text-red-500 mx-auto mb-8 animate-pulse">
                                <AlertCircle size={40} />
                            </div>
                            <h2 className="text-3xl font-bold text-white mb-4 uppercase tracking-tighter">System Breach Detected</h2>
                            <p className="text-red-400 font-bold mb-8 uppercase tracking-widest text-sm">
                                Analysis session terminated. Intrusion detected from unauthorized node.
                            </p>
                            <button 
                                onClick={() => setShowBreachAlert(false)}
                                className="w-full py-4 bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-widest rounded-xl transition-all"
                            >
                                Re-establish Security
                            </button>
                        </MotionDiv>
                    </MotionDiv>
                )}
            </AnimatePresence>
            </div>
        </PublicLayout>
    );
};

export default CypherAIDemo;
