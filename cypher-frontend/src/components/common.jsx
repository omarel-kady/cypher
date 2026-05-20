
export function SeverityBadge({ severity }) {
    if (!severity) return null;
    const classMap = {
        CRITICAL: 'badge-critical',
        HIGH: 'badge-high',
        MEDIUM: 'badge-medium',
        LOW: 'badge-low',
        NONE: 'badge-none',
    };
    return (
        <span className={classMap[severity] || 'badge-none'}>
            {severity}
        </span>
    );
}

export function StatusBadge({ status }) {
    if (!status) return null;
    
    // Normalize status strings (handling potential enum-like strings from backend)
    const normalizedStatus = String(status).includes('.') 
        ? String(status).split('.').pop() 
        : String(status);

    const classMap = {
        PUBLISHED: 'badge-published',
        ACTIVE: 'badge-active',
        VERIFIED: 'badge-active', // Added for Org verification
        DRAFT: 'badge-draft',
        PENDING: 'badge-pending',
        PENDING_SUBMISSION: 'badge-draft', // gray badge
        PENDING_VERIFICATION: 'badge-pending', // yellow badge
        PENDING_ESCROW: 'badge-pending',
        CLOSED: 'badge-closed',
        REJECTED: 'badge-rejected',
        RESOLVED: 'badge-resolved',
        DISPUTED: 'badge-disputed',
        NEEDS_INFO: 'badge-needs-info',
        SUBMITTED: 'badge-pending',
        IN_REVIEW: 'badge-pending',
        ACCEPTED: 'badge-published',
        SELECTED: 'badge-published',
        COMPLETED: 'badge-resolved',
        SUSPENDED: 'badge-rejected',
        BANNED: 'badge-rejected',
        WITHDRAWN: 'badge-closed',
        PAID: 'badge-resolved',
        SENT: 'badge-pending',
        CANCELLED: 'badge-closed',
        OVERDUE: 'badge-rejected',
        HELD: 'badge-pending',
        CONFIRMED: 'badge-published',
        FIXED: 'badge-resolved',
        WONT_FIX: 'badge-closed',
        DUPLICATE: 'badge-disputed',
        NEW: 'badge-pending',
    };
    return (
        <span className={classMap[normalizedStatus] || 'badge-none'}>
            {normalizedStatus.replace('_', ' ')}
        </span>
    );
}

export function LoadingSpinner({ size = 'md' }) {
    const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' };
    return (
    <div className={`animate-spin rounded-full border-2 border-t-[var(--accent)] ${sizes[size]}`} style={{ borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }} />
    );
}

// Split "First REST OF WORDS" → first word white, rest indigo
// Split "First REST OF WORDS" → first word white, rest indigo (or all indigo if allColored=true)
function SplitTitle({ title, size = 'normal', allColored = false }) {
    const words = String(title).trim().split(/\s+/);
    const first = words[0];
    const rest = words.slice(1).join(' ');
    
    const cls = size === 'large'
        ? "text-2xl md:text-3xl font-bold tracking-tighter uppercase leading-none font-['Space_Grotesk'] group cursor-default"
        : "text-lg sm:text-xl md:text-2xl font-bold tracking-tighter uppercase leading-none font-['Space_Grotesk'] group cursor-default";

    return (
        <h1 className={cls}>
            <span className={`${allColored ? 'text-indigo-400' : 'text-white'} group-hover:text-white transition-all duration-300`}>{first}</span>
            {rest && <span className="text-indigo-400 group-hover:text-indigo-300 transition-all duration-300"> {rest}</span>}
        </h1>
    );
}

export function PageHeader({ title, subtitle, actions, variant }) {
    if (variant === 'premium') {
        return (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                <div>
                    <SplitTitle title={title} size="large" allColored={true} />
                    {subtitle && (
                        <p className="text-sm text-white/70 font-medium leading-relaxed max-w-xl mt-3">
                            {subtitle}
                        </p>
                    )}
                </div>
                {actions && <div className="flex items-center gap-3 shrink-0 self-start sm:self-auto">{actions}</div>}
            </div>
        );
    }

    return (
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6 sm:mb-8">
            <div className="max-w-2xl">
                <SplitTitle title={title} />
                {subtitle && (
                    <p className="text-xs sm:text-sm text-white/60 font-medium mt-2 leading-relaxed">
                        {subtitle}
                    </p>
                )}
            </div>
            {actions && <div className="flex items-center gap-2 self-start sm:self-auto">{actions}</div>}
        </div>
    );
}

export function EmptyState({ icon: Icon, title, description, action }) {
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
            {Icon && <Icon className="h-12 w-12 mb-4 text-[var(--text-4)]" />}
            <h3 className="text-sm font-medium text-[var(--text-2)] mb-1">{title}</h3>
            {description && <p className="text-xs text-[var(--text-4)] mb-4">{description}</p>}
            {action}
        </div>
    );
}

export function StatCard({ title, value, icon: Icon, trend, color = 'indigo' }) {
    const colors = {
        indigo: 'text-indigo-400 bg-indigo-500/10',
        green: 'text-emerald-400 bg-emerald-500/10',
        red: 'text-red-400 bg-red-500/10',
        yellow: 'text-yellow-400 bg-yellow-500/10',
        blue: 'text-blue-400 bg-blue-500/10',
    };
    return (
        <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-[var(--text-3)]">{title}</span>
                {Icon && (
                    <span className={`p-2 rounded-lg ${colors[color]} border border-white/5`}>
                        <Icon className="h-4 w-4" />
                    </span>
                )}
            </div>
            <div className="text-2xl font-semibold" style={{ color: 'var(--text)', fontWeight: 590 }}>{value}</div>
            {trend !== undefined && (
                <div className={`text-xs mt-1 ${trend >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                    {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
                </div>
            )}
        </div>
    );
}

export function ErrorMsg({ message }) {
    if (!message) return null;
    return (
        <p className="mt-1 text-xs font-semibold text-red-500 uppercase tracking-widest ml-4">
            {message}
        </p>
    );
}

export function GradientText({ children, className = "" }) {
    return (
        <span className={`bg-gradient-to-r from-indigo-400 to-indigo-600 bg-clip-text text-transparent inline-block ${className}`}>
            {children}
        </span>
    );
}

import EncryptButton from './animation/EncryptButton';
export { EncryptButton };
