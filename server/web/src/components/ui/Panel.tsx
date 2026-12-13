import React from 'react';

interface PanelProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  /** Override body padding, e.g. "p-0" for edge-to-edge tables. */
  bodyClassName?: string;
  children: React.ReactNode;
}

/** Titled card that takes part in the page entrance animation. */
export const Panel: React.FC<PanelProps> = ({ title, description, action, className = '', bodyClassName, children }) => (
  <section data-reveal className={`bg-surface border border-line rounded-xl shadow-card min-w-0 ${className}`}>
    {(title || action) && (
      <header className="flex items-center justify-between gap-4 px-5 pt-4 pb-3">
        <div className="min-w-0">
          {title && <h2 className="text-base font-medium text-ink">{title}</h2>}
          {description && <p className="text-xs text-ink-3 mt-0.5">{description}</p>}
        </div>
        {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
      </header>
    )}
    <div className={bodyClassName ?? (title || action ? 'px-5 pb-5' : 'p-5')}>{children}</div>
  </section>
);

export default Panel;
