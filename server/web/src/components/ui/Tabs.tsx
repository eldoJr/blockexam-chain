import { useId } from 'react';
import { motion } from 'motion/react';

interface TabsProps<T extends string> {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  className?: string;
}

/** Segmented filter. The selected surface slides between options (motion shared layout). */
export function Tabs<T extends string>({ tabs, value, onChange, label, className = '' }: TabsProps<T>) {
  const group = useId();
  return (
    <div role="tablist" aria-label={label} className={`inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-raised ${className}`}>
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative h-7 px-2.5 rounded-md text-sm transition-colors duration-150 ${active ? 'text-ink' : 'text-ink-2 hover:text-ink'}`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${group}`}
                aria-hidden
                className="absolute inset-0 rounded-md bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_rgb(23_23_23/0.06)]"
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            <span className="relative">
              {tab.label}
              {tab.count !== undefined && <span className="ml-1.5 font-mono text-xs text-ink-3 tabular-nums">{tab.count}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
