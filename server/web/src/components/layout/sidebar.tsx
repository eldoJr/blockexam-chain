import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutGrid, FileText, FileCode2, Route, ScrollText, ShieldAlert, Activity, BookOpen, LifeBuoy } from 'lucide-react';
import logo from '../../assets/images/logo.png';
import { alerts } from '../../data/mock';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  count?: number;
}

const ICON = { size: 16, strokeWidth: 1.5 };
const openAlerts = alerts.filter((a) => !a.acknowledged).length;

const groups: { label?: string; items: NavItem[] }[] = [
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

const rowClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 h-8 px-2.5 rounded-lg text-sm transition-colors duration-150 ${
    isActive ? 'bg-surface text-ink font-medium shadow-[0_1px_2px_rgb(0_0_0/0.06),0_0_0_1px_rgb(23_23_23/0.06)]' : 'text-ink-2 hover:text-ink hover:bg-raised'
  }`;

export const Sidebar: React.FC = () => (
  <aside className="w-60 h-screen flex flex-col bg-sidebar border-r border-line">
    <div className="h-14 px-5 flex items-center gap-2.5 shrink-0">
      <img src={logo} alt="" className="w-5 h-5" />
      <span className="text-[15px] font-semibold text-ink">TechMoz</span>
      <span className="text-[15px] text-ink-3">BlockExam</span>
    </div>

    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pt-2">
      {groups.map((g, gi) => (
        <div key={gi} className={gi > 0 ? 'mt-6' : ''}>
          {g.label && <div className="px-2.5 mb-1 text-xs text-ink-3">{g.label}</div>}
          <ul className="space-y-0.5">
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

    <div className="px-3 pb-4 shrink-0">
      <ul className="space-y-0.5 mb-3">
        <li>
          <a href="#guides" className="flex items-center gap-2.5 h-8 px-2.5 rounded-lg text-sm text-ink-2 hover:text-ink hover:bg-raised transition-colors">
            <span className="w-4 flex justify-center text-ink-3"><BookOpen {...ICON} /></span>
            Guides
          </a>
        </li>
        <li>
          <a href="#support" className="flex items-center gap-2.5 h-8 px-2.5 rounded-lg text-sm text-ink-2 hover:text-ink hover:bg-raised transition-colors">
            <span className="w-4 flex justify-center text-ink-3"><LifeBuoy {...ICON} /></span>
            Support
          </a>
        </li>
      </ul>
      <div className="mx-1 px-3 py-2.5 rounded-lg border border-line bg-surface">
        <div className="flex items-center gap-2 text-xs text-ink">
          <span aria-hidden className="w-1.5 h-1.5 rounded-full bg-positive" />
          Polygon network
        </div>
        <div className="mt-0.5 pl-3.5 font-mono text-2xs text-ink-3">4 of 5 validators in sync</div>
      </div>
    </div>
  </aside>
);

export default Sidebar;
