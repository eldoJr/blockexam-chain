import { useId } from 'react';
import { motion } from 'motion/react';

interface TabsProps<T extends string> {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  className?: string;
}

/** Underline tabs. The 2px marker slides between options (motion shared layout). */
export function Tabs<T extends string>({ tabs, value, onChange, label, className = '' }: TabsProps<T>) {
  const group = useId();
  return (
    <div role="tablist" aria-label={label} className={`inline-flex items-stretch gap-s3 ${className}`}>
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative h-10 text-sm transition-colors duration-150 ${active ? 'text-ink font-semibold' : 'text-ink-2 hover:text-ink'}`}
          >
            {tab.label}
            {tab.count !== undefined && <span className="ml-s2 font-mono text-xs font-normal text-ink-3 tabular-nums">{tab.count}</span>}
            {active && (
              <motion.span
                layoutId={`tab-${group}`}
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-0.5 bg-ink"
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
