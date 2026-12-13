import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, MessageSquare, User, ShieldCheck, LogOut, Monitor, Sun, Moon } from 'lucide-react';
import { Dropdown } from '../ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { ROLE_LABEL } from '../../lib/roles';
import { useApi } from '../../lib/useApi';
import { formatDateTime } from '../../data/format';
import { useTheme } from '../../lib/theme';
import type { ThemeChoice } from '../../lib/theme';

type Menu = 'messages' | 'alerts' | 'profile' | null;
const ICON = { size: 16, strokeWidth: 1.5 };

const iconButton = (active: boolean) =>
  `relative w-10 h-10 inline-flex items-center justify-center transition-colors duration-150 ${active ? 'bg-raised text-ink' : 'text-ink-2 hover:text-ink hover:bg-raised'}`;

const THEMES: { id: ThemeChoice; label: string; icon: React.ReactNode }[] = [
  { id: 'system', label: 'System', icon: <Monitor size={14} strokeWidth={1.5} /> },
  { id: 'light', label: 'Light', icon: <Sun size={14} strokeWidth={1.5} /> },
  { id: 'dark', label: 'Dark', icon: <Moon size={14} strokeWidth={1.5} /> },
];

/** Three-state appearance setting, placed in the account menu rather than the page chrome. */
const AppearanceSetting: React.FC = () => {
  const [theme, setTheme] = useTheme();
  return (
    <fieldset className="px-s3 py-s2 border-t border-line mt-s1">
      <legend className="sr-only">Appearance</legend>
      <div className="text-xs font-semibold text-ink-2 pt-s2 mb-s2" aria-hidden>
        Appearance
      </div>
      <div className="grid grid-cols-3 border border-line-strong">
        {THEMES.map((t) => (
          <label
            key={t.id}
            className={`h-8 inline-flex items-center justify-center gap-s1 text-xs cursor-pointer transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--focus)] ${
              theme === t.id ? 'bg-ink text-on-ink font-semibold' : 'text-ink-2 hover:bg-raised'
            }`}
          >
            <input type="radio" name="appearance" value={t.id} checked={theme === t.id} onChange={() => setTheme(t.id)} className="sr-only" />
            {t.icon}
            {t.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
};

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState<Menu>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const { user, signOut } = useAuth();
  const { data: alertData } = useApi(() => api.alerts('open'), [], { pollMs: 30_000 });
  const open = alertData?.items ?? [];
  const initials = (user?.name ?? '').split(/[\s.]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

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
    <header className="h-16 px-s5 flex items-center justify-between gap-s4 bg-surface border-b border-line">
      <form role="search" onSubmit={submit} className="relative w-full max-w-sm">
        <label htmlFor="global-search" className="sr-only">
          Search the audit log
        </label>
        <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" />
        <input
          ref={searchRef}
          id="global-search"
          type="search"
          enterKeyHint="search"
          placeholder="Search papers, hashes, actors"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field pl-9 pr-10 bg-canvas border-transparent hover:border-line-strong"
        />
        <kbd className="absolute right-2 top-1/2 -translate-y-1/2 h-6 min-w-6 px-1 inline-flex items-center justify-center border border-line-strong bg-surface font-mono text-xs text-ink-3">
          /
        </kbd>
      </form>

      <div ref={barRef} className="flex items-center gap-s1">
        <div className="relative">
          <button type="button" aria-label="Messages" aria-expanded={menu === 'messages'} className={iconButton(menu === 'messages')} onClick={() => toggle('messages')}>
            <MessageSquare {...ICON} />
          </button>
          <Dropdown isOpen={menu === 'messages'} title="Messages" items={[{ label: 'No new messages', hint: 'Secure messages from exam boards appear here' }]} />
        </div>

        <div className="relative">
          <button type="button" aria-label={`Alerts, ${open.length} open`} aria-expanded={menu === 'alerts'} className={iconButton(menu === 'alerts')} onClick={() => toggle('alerts')}>
            <Bell {...ICON} />
            {open.length > 0 && (
              <span aria-hidden className="absolute top-1 right-0.5 min-w-4 h-4 px-1 bg-accent text-accent-on text-[10px] leading-4 font-bold text-center tabular-nums">
                {open.length}
              </span>
            )}
          </button>
          <Dropdown
            isOpen={menu === 'alerts'}
            title={open.length ? `${open.length} open alerts` : 'No open alerts'}
            className="w-80"
            items={open.slice(0, 3).map((a) => ({ label: a.title, hint: `${a.source} · ${formatDateTime(a.at)}`, onClick: () => navigate('/alerts') }))}
            footer={
              <button type="button" onClick={() => navigate('/alerts')} className="w-full h-10 px-s3 text-left text-sm font-semibold text-ink hover:bg-raised transition-colors">
                View all alerts
              </button>
            }
          />
        </div>

        <span aria-hidden className="w-px h-6 bg-line mx-s2" />

        <div className="relative">
          <button
            type="button"
            aria-expanded={menu === 'profile'}
            onClick={() => toggle('profile')}
            className={`flex items-center gap-s2 h-10 pl-s1 pr-s3 transition-colors duration-150 ${menu === 'profile' ? 'bg-raised' : 'hover:bg-raised'}`}
          >
            <span className="w-8 h-8 bg-ink text-on-ink inline-flex items-center justify-center text-xs font-bold">{initials}</span>
            <span className="text-left leading-tight">
              <span className="block text-sm font-semibold text-ink">{user?.name}</span>
              <span className="block text-xs text-ink-3">{user ? ROLE_LABEL[user.role] : ''}</span>
            </span>
          </button>
          <Dropdown
            isOpen={menu === 'profile'}
            className="w-72"
            items={[
              { label: user?.email ?? 'Profile', hint: user ? ROLE_LABEL[user.role] : undefined, icon: <User size={14} strokeWidth={1.5} /> },
              { label: 'Security settings', hint: 'OTP, sessions, devices', icon: <ShieldCheck size={14} strokeWidth={1.5} /> },
            ]}
            footer={
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  navigate('/login', { replace: true });
                }}
                className="w-full h-10 px-s3 flex items-center gap-s2 text-left text-sm text-negative hover:bg-raised transition-colors"
              >
                <LogOut size={14} strokeWidth={1.5} /> Sign out
              </button>
            }
          >
            <AppearanceSetting />
          </Dropdown>
        </div>
      </div>
    </header>
  );
};

export default Header;
