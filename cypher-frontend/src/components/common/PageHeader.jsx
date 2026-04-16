/**
 * PageHeader — shared page title + subtitle used across dashboard pages.
 *
 * Props:
 *   title    {string}       — primary heading
 *   subtitle {string}       — optional secondary line
 *   children {ReactNode}    — optional right-side actions
 */
export default function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap">
      <div>
        <h1
          className="text-2xl font-extrabold tracking-tight"
          style={{ color: '#e8eaf0' }}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm" style={{ color: 'rgba(255,255,255,0.38)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {children && (
        <div className="flex items-center gap-3 flex-shrink-0">
          {children}
        </div>
      )}
    </div>
  );
}
