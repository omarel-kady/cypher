import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/common';
import {
    Monitor, Terminal, Download, CheckCircle, Copy,
    ChevronUp, ChevronDown, BookOpen, ArrowLeft
} from 'lucide-react';

// ── Code block helper ─────────────────────────────────────────────────────────
function CodeBlock({ children }) {
    const [copied, setCopied] = useState(false);
    const copy = () => {
        navigator.clipboard.writeText(children);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    return (
        <div className="relative group">
            <pre className="bg-black/60 border border-gray-800 rounded-lg p-3 text-xs text-green-400 font-mono overflow-x-auto whitespace-pre-wrap">
                {children}
            </pre>
            <button
                onClick={copy}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded bg-gray-800 hover:bg-gray-700"
            >
                {copied ? <CheckCircle className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3 text-gray-400" />}
            </button>
        </div>
    );
}

export default function VPNSetupGuide() {
    const navigate = useNavigate();
    const [openTab, setOpenTab] = useState('windows');
    const [openStep, setOpenStep] = useState(1);

    const tabs = [
        { id: 'windows', label: 'Windows', icon: Monitor },
        { id: 'wsl', label: 'WSL / Linux', icon: Terminal },
    ];

    const windowsSteps = [
        {
            n: 1,
            title: 'Install WireGuard',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Download and install the official WireGuard client for Windows:</p>
                    <a
                        href="https://www.wireguard.com/install/"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 btn btn-secondary text-sm"
                    >
                        <Download className="h-4 w-4" /> wireguard.com/install
                    </a>
                    <p className="text-xs text-gray-500 mt-1">Run the installer and open the WireGuard app.</p>
                </div>
            ),
        },
        {
            n: 2,
            title: 'Generate your key pair',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Open <strong className="text-white">PowerShell</strong> or <strong className="text-white">Command Prompt</strong> and run:</p>
                    <CodeBlock>{`# Open WireGuard app → click "Add Tunnel" → "Add empty tunnel"
# WireGuard will auto-generate a key pair for you
# Copy the public key shown — you won't need it manually`}</CodeBlock>
                    <p className="text-xs text-gray-500">WireGuard on Windows generates keys automatically when you create a tunnel.</p>
                </div>
            ),
        },
        {
            n: 3,
            title: 'Import the .conf file',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">After downloading your <code className="text-indigo-300">.conf</code> file from above:</p>
                    <ol className="text-sm text-gray-400 space-y-1 list-decimal list-inside">
                        <li>Open the <strong className="text-white">WireGuard</strong> app</li>
                        <li>Click <strong className="text-white">"Import tunnel(s) from file"</strong></li>
                        <li>Select your downloaded <code className="text-indigo-300">&lt;your-vpn-username&gt;.conf</code> file</li>
                        <li>The tunnel will appear in the list</li>
                    </ol>
                    <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3 mt-2">
                        <p className="text-xs text-blue-300">✓ The .conf file includes your complete configuration with a pre-generated private key — just import and activate.</p>
                    </div>
                </div>
            ),
        },
        {
            n: 4,
            title: 'Connect',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">In the WireGuard app:</p>
                    <ol className="text-sm text-gray-400 space-y-1 list-decimal list-inside">
                        <li>Select the <strong className="text-white">cypher</strong> tunnel</li>
                        <li>Click <strong className="text-white">"Activate"</strong></li>
                        <li>Status changes to <strong className="text-emerald-400">Active</strong></li>
                    </ol>
                    <p className="text-sm text-gray-400 mt-2">Then return to the VPN Access page to start logging your session.</p>
                </div>
            ),
        },
        {
            n: 5,
            title: 'Verify connection',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Open PowerShell and test:</p>
                    <CodeBlock>{`# Ping the VPN gateway (GCP VM internal address)
ping 10.100.0.1

# Check your VPN-assigned IP
ipconfig | findstr 10.100

# Regular internet bypasses the VPN (split-tunnel)
ping 8.8.8.8`}</CodeBlock>
                    <p className="text-xs text-gray-500 mt-1">A reply from 10.100.0.1 confirms you are connected to the Cypher VPN node.</p>
                </div>
            ),
        },
    ];

    const wslSteps = [
        {
            n: 1,
            title: 'Install WireGuard tools',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Open your WSL terminal and run:</p>
                    <CodeBlock>{`sudo apt update
sudo apt install wireguard-tools -y`}</CodeBlock>
                </div>
            ),
        },
        {
            n: 2,
            title: 'Generate your key pair',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Generate a private and public key:</p>
                    <CodeBlock>{`wg genkey | tee privatekey | wg pubkey > publickey

# View your private key (keep secret)
cat privatekey

# View your public key (share with platform)
cat publickey`}</CodeBlock>
                </div>
            ),
        },
        {
            n: 3,
            title: 'Edit the .conf file',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Copy the downloaded config to WireGuard directory:</p>
                    <CodeBlock>{`sudo cp ~/Downloads/cypher_*.conf /etc/wireguard/cypher.conf`}</CodeBlock>
                    <p className="text-sm text-gray-400 mt-2">Replace the private key placeholder:</p>
                    <CodeBlock>{`sudo nano /etc/wireguard/cypher.conf

# Replace this line:
# PrivateKey = <YOUR_PRIVATE_KEY>
# With your actual private key from step 2:
# PrivateKey = <output of: cat privatekey>`}</CodeBlock>
                    <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-lg p-3 mt-2">
                        <p className="text-xs text-yellow-300">⚠ Make sure the first line is <code>[Interface]</code> with no dash or extra characters before it.</p>
                    </div>
                </div>
            ),
        },
        {
            n: 4,
            title: 'Connect',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Start the VPN tunnel:</p>
                    <CodeBlock>{`sudo wg-quick up cypher`}</CodeBlock>
                    <p className="text-sm text-gray-400 mt-2">Verify it connected:</p>
                    <CodeBlock>{`sudo wg show
# Look for: latest handshake: X seconds ago`}</CodeBlock>
                    <p className="text-sm text-gray-400 mt-2">Then return to the VPN Access page to start logging your session.</p>
                </div>
            ),
        },
        {
            n: 5,
            title: 'Verify connection',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Test the tunnel:</p>
                    <CodeBlock>{`# Should reach the VPN server (0% packet loss)
ping -c 3 10.100.0.1

# Regular internet bypasses VPN (split-tunnel)
ping -c 3 8.8.8.8`}</CodeBlock>
                </div>
            ),
        },
        {
            n: 6,
            title: 'Disconnect when done',
            content: (
                <div className="space-y-2">
                    <p className="text-sm text-gray-400">Always log your session disconnect on the VPN Access page first, then:</p>
                    <CodeBlock>{`sudo wg-quick down cypher`}</CodeBlock>
                </div>
            ),
        },
    ];

    const steps = openTab === 'windows' ? windowsSteps : wslSteps;

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4 mb-2">
                <button 
                    onClick={() => navigate('/researcher/vpn')}
                    className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300 transition-colors"
                    title="Back to VPN Access"
                >
                    <ArrowLeft className="h-5 w-5" />
                </button>
                <PageHeader
                    title="Connection Setup Guide"
                    subtitle="Step-by-step instructions to install WireGuard and connect to the Cypher testing node."
                    icon={BookOpen}
                />
            </div>

            <div className="card border border-slate-800">
                {/* OS Tabs */}
                <div className="flex border-b border-gray-800 bg-black/20 rounded-t-xl overflow-hidden">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => { setOpenTab(tab.id); setOpenStep(1); }}
                            className={`flex items-center justify-center gap-2 px-6 py-4 text-sm font-medium transition-colors flex-1 sm:flex-none sm:w-48 ${
                                openTab === tab.id
                                    ? 'text-indigo-400 border-b-2 border-indigo-500 bg-indigo-500/10'
                                    : 'text-gray-400 hover:text-gray-300 hover:bg-gray-800/50'
                            }`}
                        >
                            <tab.icon className="h-4 w-4" />
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Steps */}
                <div className="p-6 space-y-4 bg-[#0a0a0c]">
                    {steps.map(step => (
                        <div key={step.n} className="border border-gray-800 rounded-xl overflow-hidden bg-gray-900/20">
                            <button
                                onClick={() => setOpenStep(openStep === step.n ? null : step.n)}
                                className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-800/40 transition-colors"
                            >
                                <div className="flex items-center gap-4">
                                    <span className="w-8 h-8 rounded-full bg-indigo-900/30 border border-indigo-500/30 text-indigo-400 text-sm font-bold flex items-center justify-center flex-shrink-0 shadow-sm">
                                        {step.n}
                                    </span>
                                    <span className="text-base font-medium text-gray-200">{step.title}</span>
                                </div>
                                {openStep === step.n
                                    ? <ChevronUp className="h-5 w-5 text-gray-500" />
                                    : <ChevronDown className="h-5 w-5 text-gray-500" />
                                }
                            </button>
                            {openStep === step.n && (
                                <div className="px-5 pb-5 pt-2 border-t border-gray-800/50 bg-black/40">
                                    <div className="ml-12">
                                        {step.content}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
