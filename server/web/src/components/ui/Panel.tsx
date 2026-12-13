import React from 'react';

interface PanelProps {
  title?: string;
  description?: React.ReactNode;
  /** Right side of the header: buttons, links, a status tag. */
  action?: React.ReactNode;
  /** Underline tabs that sit on the header rule. */
  tabs?: React.ReactNode;
  className?: string;
  /** Override body padding, e.g. "p-0" for edge-to-edge tables. */
  bodyClassName?: string;
  children: React.ReactNode;
}

/** Boxed section with a ruled header. Takes part in the page entrance animation. */
export const Panel: React.FC<PanelProps> = ({ title, description, action, tabs, className = '', bodyClassName, children }) => {
  const hasHeader = Boolean(title || action || tabs);
  return (
    <section data-reveal className={`bg-surface border border-line min-w-0 ${className}`}>
      {hasHeader && (
        <header className="flex items-stretch justify-between gap-s4 px-s4 min-h-14 border-b border-line">
          <div className="flex items-stretch gap-s5 min-w-0">
            {title && (
              <div className="py-s3 min-w-0 self-center">
                <h2 className="text-base font-semibold text-ink">{title}</h2>
                {description && <p className="text-xs text-ink-3 mt-s1">{description}</p>}
              </div>
            )}
            {tabs && <div className="self-end">{tabs}</div>}
          </div>
          {action && <div className="flex items-center gap-s2 shrink-0">{action}</div>}
        </header>
      )}
      <div className={bodyClassName ?? 'p-s4'}>{children}</div>
    </section>
  );
};

export default Panel;
