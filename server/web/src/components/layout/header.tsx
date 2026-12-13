import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, MessageSquare, User, ShieldCheck, SlidersHorizontal, LogOut } from 'lucide-react';
import { Dropdown } from '../ui';
import { alerts } from '../../data/mock';
import { formatDateTime } from '../../data/format';

type Menu = 'messages' | 'alerts' | 'profile' | null;
const ICON = { size: 16, strokeWidth: 1.5 };

const iconButton = (active: boolean) =>
  `relative w-8 h-8 inline-flex items-center justify-center rounded-lg transition-colors duration-150 ${
    active ? 'bg-raised text-ink' : 'text-ink-2 hover:text-ink hover:bg-raised'
  }`;

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState<Menu>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const open = alerts.filter((a) => !a.acknowledged);

  // "/" focuses search; Esc or outside click closes menus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') setMenu(null);
    };
    const onClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, []);

  const toggle = (m: Exclude<Menu, null>) => setMenu((cur) => (cur === m ? null : m));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/audit?q=${encodeURIComponent(q)}` : '/audit');
  };

  return (
    <header className="h-14 px-8 flex items-center justify-between gap-6 bg-canvas/95 border-b border-line">
      <form role="search" onSubmit={submit} className="relative w-full max-w-sm">
        <label htmlFor="global-search" className="sr-only">
          Search the audit log
        </label>
        <Search size={14} strokeWidth={1.75} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
        <input
          ref={searchRef}
          id="global-search"
          type="search"
          enterKeyHint="search"
          placeholder="Search papers, hashes, actors"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field h-8 pl-8 pr-9 bg-surface"
        />
        <kbd className="absolute right-2 top-1/2 -translate-y-1/2 h-5 min-w-5 px-1 inline-flex items-center justify-center rounded border border-line-strong bg-canvas font-mono text-2xs text-ink-3">
          /
        </kbd>
      </form>

      <div ref={barRef} className="flex items-center gap-1">
        <div className="relative">
          <button type="button" aria-label="Messages" aria-expanded={menu === 'messages'} className={iconButton(menu === 'messages')} onClick={() => toggle('messages')}>
            <MessageSquare {...ICON} />
          </button>
          <Dropdown isOpen={menu === 'messages'} title="Messages" items={[{ label: 'No new messages', hint: 'Secure messages from exam boards appear here' }]} />
        </div>

        <div className="relative">
          <button type="button" aria-label={`Alerts, ${open.length} open`} aria-expanded={menu === 'alerts'} className={iconButton(menu === 'alerts')} onClick={() => toggle('alerts')}>
            <Bell {...ICON} />
            {open.length > 0 && <span aria-hidden className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-negative ring-2 ring-canvas" />}
          </button>
          <Dropdown
            isOpen={menu === 'alerts'}
            title={`${open.length} open alerts`}
            className="w-80"
            items={open.slice(0, 3).map((a) => ({ label: a.title, hint: `${a.source} · ${formatDateTime(a.at)}`, onClick: () => navigate('/alerts') }))}
            footer={
              <button type="button" onClick={() => navigate('/alerts')} className="w-full h-8 px-2.5 rounded-lg text-left text-sm text-accent hover:bg-raised transition-colors">
                View all alerts
              </button>
            }
          />
        </div>

        <span aria-hidden className="w-px h-5 bg-line-strong mx-2" />

        <div className="relative">
          <button
            type="button"
            aria-expanded={menu === 'profile'}
            onClick={() => toggle('profile')}
            className={`flex items-center gap-2.5 h-9 pl-1 pr-2.5 rounded-lg transition-colors duration-150 ${menu === 'profile' ? 'bg-raised' : 'hover:bg-raised'}`}
          >
            <span className="w-7 h-7 rounded-full bg-ink text-white inline-flex items-center justify-center text-xs font-medium">AN</span>
            <span className="text-left leading-tight">
              <span className="block text-sm text-ink">A. Ngwenya</span>
              <span className="block text-2xs text-ink-3">Exam registrar</span>
            </span>
          </button>
          <Dropdown
            isOpen={menu === 'profile'}
            items={[
              { label: 'Profile', icon: <User size={14} strokeWidth={1.5} /> },
              { label: 'Security settings', hint: 'OTP, sessions, devices', icon: <ShieldCheck size={14} strokeWidth={1.5} /> },
              { label: 'Preferences', icon: <SlidersHorizontal size={14} strokeWidth={1.5} /> },
              { label: 'Sign out', icon: <LogOut size={14} strokeWidth={1.5} />, danger: true, onClick: () => navigate('/login') },
            ]}
          />
        </div>
      </div>
    </header>
  );
};

export default Header;
