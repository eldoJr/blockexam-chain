import React from 'react';
import { Header } from '../../components/layout/header';
import { Sidebar } from '../../components/layout/sidebar';

export const AlertsCenter: React.FC = () => {
  return (
    <div className="min-h-screen bg-bg-primary-dark flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <Header />
        
        <main className="flex-1 p-8 overflow-auto">
          <div className="mb-8">
            <h1 className="text-2xl font-display font-bold text-text-primary mb-2">
              Alerts Center
            </h1>
            <p className="text-text-secondary text-sm">System notifications and security alerts</p>
          </div>
          
          <div className="bg-bg-secondary rounded-lg p-6 border border-bg-light/10">
            <h3 className="text-text-primary font-medium text-sm mb-2">Active Alerts</h3>
            <p className="text-text-secondary text-xs">Monitor system security and integrity alerts</p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AlertsCenter;