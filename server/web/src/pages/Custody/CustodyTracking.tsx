import React from 'react';
import { Header } from '../../components/layout/header';
import { Sidebar } from '../../components/layout/sidebar';
import { Card } from '../../components/ui/card';

export const CustodyTracking: React.FC = () => {
  return (
    <div className="min-h-screen bg-bg-primary-dark flex">
      <div className="fixed left-0 top-0 h-full z-10">
        <Sidebar />
      </div>
      
      <div className="flex-1 flex flex-col ml-56">
        <div className="fixed top-0 left-56 right-0 z-10">
          <Header />
        </div>
        
        <main className="flex-1 p-8 overflow-auto mt-12">
          <div className="mb-8">
            <h1 className="text-text-primary text-2xl font-bold mb-2">Custody Tracking</h1>
            <p className="text-text-secondary">Complete paper lifecycle tracking and monitoring</p>
          </div>
          
          <div className="grid grid-cols-12 gap-4">
            <Card className="col-span-12 h-96">
              <h3 className="text-text-secondary font-medium text-sm mb-4">Paper Lifecycle Management</h3>
              <div className="flex items-center justify-center h-80 bg-gradient-to-br from-bg-primary to-bg-secondary rounded">
                <div className="text-center">
                  <div className="text-text-primary text-lg mb-2">📋 Custody Tracking</div>
                  <div className="text-text-muted text-sm">Complete paper lifecycle tracking from creation to completion</div>
                </div>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
};