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
    <div className={`animate-spin rounded-full border-2 border-t-[#7170ff] ${sizes[size]}`} style={{ borderColor: 'rgba(255,255,255,0.08)', borderTopColor: '#7170ff' }} />
    );
}

export function PageHeader({ title, subtitle, actions }) {
    return (
        <div className="flex items-start justify-between mb-6">
            <div>
                <h1 className="text-xl tracking-[-0.24px]" style={{ color: '#f7f8f8', fontWeight: 590 }}>{title}</h1>
                {subtitle && <p className="text-sm text-zinc-300 mt-0.5">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
    );
}

export function EmptyState({ icon: Icon, title, description, action }) {
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
            {Icon && <Icon className="h-12 w-12 mb-4" style={{ color: '#34343a' }} />}
            <h3 className="text-sm font-medium text-gray-200 mb-1">{title}</h3>
            {description && <p className="text-xs text-zinc-400 mb-4">{description}</p>}
            {action}
        </div>
    );
}

export function StatCard({ title, value, icon: Icon, trend, color = 'indigo' }) {
    const colors = {
        indigo: 'text-indigo-400 bg-indigo-900/30',
        green: 'text-emerald-400 bg-emerald-900/30',
        red: 'text-red-400 bg-red-900/30',
        yellow: 'text-yellow-400 bg-yellow-900/30',
        blue: 'text-blue-400 bg-blue-900/30',
    };
    return (
        <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-zinc-300">{title}</span>
                {Icon && (
                    <span className={`p-2 rounded-lg ${colors[color]}`}>
                        <Icon className="h-4 w-4" />
                    </span>
                )}
            </div>
            <div className="text-2xl" style={{ color: '#f7f8f8', fontWeight: 590 }}>{value}</div>
            {trend !== undefined && (
                <div className={`text-xs mt-1 ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
                </div>
            )}
        </div>
    );
}
