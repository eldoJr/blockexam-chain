import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutGrid, FileText, FileCode2, Route, ScrollText, ShieldAlert, Activity, BookOpen, LifeBuoy } from 'lucide-react';
import { Logo } from '../ui/BrandMark';
import { api } from '../../lib/api';
import { useApi } from '../../lib/useApi';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  count?: number;
}

const ICON = { size: 16, strokeWidth: 1.5 };
const groups = (openAlerts: number): { label?: string; items: NavItem[] }[] => [
  { items: [{ label: 'Overview', path: '/dashboard', icon: <LayoutGrid {...ICON} /> }] },
  {
    label: 'Exam papers',
    items: [
      { label: 'Paper generation', path: '/ai-generator', icon: <FileText {...ICON} /> },
      { label: 'Smart contracts', path: '/contracts', icon: <FileCode2 {...ICON} /> },
      { label: 'Custody', path: '/custody', icon: <Route {...ICON} /> },
    ],
  },
  {
    label: 'Oversight',
    items: [
      { label: 'Audit log', path: '/audit', icon: <ScrollText {...ICON} /> },
      { label: 'Security alerts', path: '/alerts', icon: <ShieldAlert {...ICON} />, count: openAlerts },
      { label: 'System health', path: '/health', icon: <Activity {...ICON} /> },
    ],
  },
];

// Active: raised surface plus a 4px red marker, the only red in the chrome.
const rowClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-s3 h-10 px-s4 text-sm transition-colors duration-150 ${
    isActive ? 'bg-raised text-ink font-semibold shadow-[inset_4px_0_0_var(--accent)]' : 'text-ink-2 hover:text-ink hover:bg-raised/60'
  }`;

const linkClass = 'flex items-center gap-s3 h-10 px-s4 text-sm text-ink-2 hover:text-ink hover:bg-raised/60 transition-colors';

/** Charcoal navigation. Forced to the dark scheme so its tokens resolve dark in both themes. */
export const Sidebar: React.FC = () => {
  const { data: alertData } = useApi(() => api.alerts('open'), [], { pollMs: 30_000 });
  const { data: meta } = useApi(() => api.meta(), []);
  const openAlerts = alertData ? Object.values(alertData.open).reduce((a, b) => a + b, 0) : 0;
  return (
  <aside className="[color-scheme:dark] w-60 h-screen flex flex-col bg-sidebar text-ink">
    <div className="h-16 px-s4 flex items-center gap-s2 shrink-0 border-b border-line">
      <Logo size="sm" byline={false} />
    </div>

    <nav aria-label="Main" className="flex-1 overflow-y-auto py-s3">
      {groups(openAlerts).map((g, gi) => (
        <div key={gi} className={gi > 0 ? 'mt-s4' : ''}>
          {g.label && <div className="px-s4 mb-s2 text-xs text-ink-3">{g.label}</div>}
          <ul>
            {g.items.map((item) => (
              <li key={item.path}>
                <NavLink to={item.path} className={rowClass}>
                  <span className="w-4 flex justify-center text-ink-3">{item.icon}</span>
                  <span className="flex-1">{item.label}</span>
                  {item.count ? <span className="font-mono text-xs text-ink-3 tabular-nums">{item.count}</span> : null}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>

    <div className="shrink-0 border-t border-line pt-s2 pb-s3">
      <ul>
        <li>
          <a href="#guides" className={linkClass}>
            <span className="w-4 flex justify-center text-ink-3"><BookOpen {...ICON} /></span>
            Guides
          </a>
        </li>
        <li>
          <a href="#support" className={linkClass}>
            <span className="w-4 flex justify-center text-ink-3"><LifeBuoy {...ICON} /></span>
            Support
          </a>
        </li>
      </ul>
      <div className="mx-s4 mt-s2 px-s3 py-s2 border border-line">
        <div className="flex items-center gap-s2 text-xs text-ink">
          <span aria-hidden className="w-1.5 h-1.5 rounded-full bg-positive" />
          {meta?.chain.network ?? 'Connecting…'}
        </div>
        <div className="mt-s1 pl-s3 text-xs text-ink-3">{meta ? (meta.chain.mode === 'evm' ? `Chain ${meta.chain.chainId}` : 'Signed, hash-linked blocks') : '\u00a0'}</div>
      </div>
    </div>
  </aside>
  );
};

export default Sidebar;
