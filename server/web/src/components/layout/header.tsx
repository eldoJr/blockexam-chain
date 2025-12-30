import React, { useState } from 'react';
import { Input, Dropdown } from '../ui';
import { User, MessageSquare, Bell, Settings, UserCircle, Mail, Inbox, AlertTriangle, Shield, Cog, LogOut } from 'lucide-react';

export const Header: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Searching for:', searchQuery);
  };

  const toggleDropdown = (dropdown: string) => {
    setActiveDropdown(activeDropdown === dropdown ? null : dropdown);
  };

  return (
    <header className="bg-bg-secondary border-b border-bg-light/10 px-6 flex items-center justify-between h-[40px]">
      {/* Global Search */}
      <div className="flex-1 flex justify-center">
        <form onSubmit={handleSearch} className="relative max-w-2xl w-full">
          <Input
            type="text"
            placeholder="Search exams, custody logs, hashes…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-[40px] bg-bg-primary border-0 text-text-primary placeholder-text-muted focus:border-text-accent rounded-none text-sm placeholder:text-xs"
          />
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
            <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </form>
      </div>

      {/* Icons Section */}
      <div className="flex items-center space-x-3">
        {/* Secure Messages */}
        <div className="relative">
          <button
            className={`p-2 text-text-secondary hover:text-text-primary transition-colors ${
              activeDropdown === 'messages' ? 'bg-bg-primary text-text-primary' : 'hover:bg-bg-primary/30'
            }`}
            onClick={() => toggleDropdown('messages')}
          >
            <MessageSquare size={16} strokeWidth={1.5} />
          </button>
          <Dropdown
            isOpen={activeDropdown === 'messages'}
            title="Messages"
            titleIcon={<Mail size={14} />}
            items={[
              { label: 'No new messages' },
              { label: 'View all messages' }
            ]}
          />
        </div>

        {/* System Alerts */}
        <div className="relative">
          <button
            className={`p-2 text-text-secondary hover:text-text-primary transition-colors ${
              activeDropdown === 'alerts' ? 'bg-bg-primary text-text-primary' : 'hover:bg-bg-primary/30'
            }`}
            onClick={() => toggleDropdown('alerts')}
          >
            <Bell size={16} strokeWidth={1.5} />
          </button>
          <Dropdown
            isOpen={activeDropdown === 'alerts'}
            title="Notifications"
            titleIcon={<Bell size={14} />}
            items={[
              { label: 'System operational' },
              { label: 'View all alerts' }
            ]}
          />
        </div>

        {/* Security Settings */}
        <div className="relative">
          <button
            className={`p-2 text-text-secondary hover:text-text-primary transition-colors ${
              activeDropdown === 'settings' ? 'bg-bg-primary text-text-primary' : 'hover:bg-bg-primary/30'
            }`}
            onClick={() => toggleDropdown('settings')}
          >
            <Settings size={16} strokeWidth={1.5} />
          </button>
          <Dropdown
            isOpen={activeDropdown === 'settings'}
            title="Settings"
            titleIcon={<Cog size={14} />}
            items={[
              { label: 'Security Settings' },
              { label: 'Preferences' }
            ]}
          />
        </div>

        {/* User Profile - Right Corner */}
        <div className="relative ml-4">
          <button
            className={`p-2 text-text-secondary hover:text-text-primary transition-colors border rounded-full ${
              activeDropdown === 'profile' ? 'border-text-accent bg-bg-primary text-text-primary' : 'border-bg-light/20 hover:border-text-accent/50'
            }`}
            onClick={() => toggleDropdown('profile')}
          >
            <User size={16} strokeWidth={1.5} />
          </button>
          <Dropdown
            isOpen={activeDropdown === 'profile'}
            title="Account"
            titleIcon={<UserCircle size={14} />}
            items={[
              { label: 'Profile Settings' },
              { label: 'Account' },
              { label: 'Logout' }
            ]}
          />
        </div>
      </div>
    </header>
  );
};

export default Header;