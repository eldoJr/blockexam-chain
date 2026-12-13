import React from 'react';

export interface DropdownItem {
  label: string;
  hint?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
}

interface DropdownProps {
  isOpen: boolean;
  title?: string;
  items: DropdownItem[];
  footer?: React.ReactNode;
  className?: string;
}

/** Menu panel anchored under its trigger. Fades and rises 4px on open. */
export const Dropdown: React.FC<DropdownProps> = ({ isOpen, title, items, footer, className = '' }) => {
  if (!isOpen) return null;
  return (
    <div
      role="menu"
      className={`absolute top-full right-0 mt-2 w-64 rounded-xl border border-line bg-surface shadow-float z-50 p-1 origin-top-right motion-safe:animate-[menu-in_180ms_cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      {title && <div className="px-2.5 pt-2 pb-1.5 text-xs font-medium text-ink-3">{title}</div>}
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          onClick={item.onClick}
          className={`w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-left text-sm transition-colors hover:bg-raised ${item.danger ? 'text-negative' : 'text-ink'}`}
        >
          {item.icon && <span className="mt-0.5 text-ink-3 shrink-0">{item.icon}</span>}
          <span className="min-w-0">
            <span className="block">{item.label}</span>
            {item.hint && <span className="block text-xs text-ink-3 mt-0.5">{item.hint}</span>}
          </span>
        </button>
      ))}
      {footer && <div className="border-t border-line mt-1 pt-1">{footer}</div>}
    </div>
  );
};

export default Dropdown;
