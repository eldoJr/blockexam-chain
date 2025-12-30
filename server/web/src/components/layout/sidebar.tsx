import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import logo from '../../assets/logo.svg';

export const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const mainSections = [
    { name: 'Home', icon: '', path: '/home' },
    { name: 'Dashboard', icon: '', path: '/dashboard' },
    { name: 'Exam Creation', icon: '', path: '/exam-creation' },
    { name: 'Custody Tracking', icon: '', path: '/custody-tracking' },
    { name: 'Alerts Center', icon: '', path: '/alerts-center' },
    { name: 'Audit Panel', icon: '', path: '/audit-panel' },
    { name: 'System Health', icon: '', path: '/system-health' }
  ];

  const helpSections = [
    { name: 'Security Docs', icon: '' },
    { name: 'Incident Protocols', icon: '' },
    { name: 'Zero-Trust Policy', icon: '' }
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <aside className="w-56 bg-bg-secondary flex flex-col min-h-screen">
      {/* Logo Header */}
      <div className="px-4 py-2 border-b border-bg-light/10 h-[40px] flex items-center">
        <div className="flex items-center space-x-3">
          <img src={logo} alt="Logo" className="w-5 h-5" />
          <h1 className="text-text-primary font-display text-base">
            <span className="font-black">TECH</span>
            <span className="font-normal">MOZ</span>
          </h1>
        </div>
      </div>
      {/* Main Navigation */}
      <nav className="flex-1 px-4 py-6 -mr-4">
        <div className="space-y-2">
          {mainSections.map((section) => (
            <button
              key={section.name}
              onClick={() => navigate(section.path)}
              className={`w-full flex items-center space-x-3 px-4 py-2 text-left transition-colors relative ${
                isActive(section.path)
                  ? 'bg-bg-primary-dark text-text-primary border-r border-r-bg-primary-dark'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-primary-dark/50 hover:border-r hover:border-r-bg-primary-dark'
              }`}
            >
              {/* Active indicator - cyan bar */}
              {isActive(section.path) && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-cyan-400 rounded-r"></div>
              )}
              <span className="text-sm">{section.icon}</span>
              <span className="font-medium text-xs">{section.name}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Bottom Help Section */}
      <div className="px-4 py-6">
        <div className="space-y-2">
          <button className="w-full text-left text-cyan-400 text-xs hover:text-cyan-300 transition-colors">
            Guides
          </button>
          <button className="w-full text-left text-cyan-400 text-xs hover:text-cyan-300 transition-colors">
            Team Help
          </button>
          <button className="w-full text-left text-cyan-400 text-xs hover:text-cyan-300 transition-colors">
            FAQ
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;