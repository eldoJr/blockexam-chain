import React from 'react';
import { Header } from '../../components/layout/header';
import { Sidebar } from '../../components/layout/sidebar';
import { Card } from '../../components/ui/card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { CircularProgress } from '../../components/ui/CircularProgress';
import DashboardHeader from './DashboardHeader';

export const Dashboard: React.FC = () => {
  return (
    <div className="min-h-screen bg-bg-primary-dark flex">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <Header />
        
        <main className="flex-1 p-8 overflow-auto">
          <DashboardHeader />
          
          {/* Dashboard Content */}
          <div className="grid grid-cols-12 gap-4">
            {/* Row 1 - Top Priority Cards */}
            {/* AI Generated Papers - Compact left, high importance */}
            <Card className="col-span-2 h-44 flex flex-col justify-center hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-1">AI Papers</h3>
              <p className="text-text-primary text-2xl font-bold animate-pulse">$ 2,345</p>
              <p className="text-text-success text-xs">+12% this month</p>
            </Card>
            
            {/* Blockchain Progress - Wide center, highest importance */}
            <Card className="col-span-7 h-44 hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-2">Blockchain Progress</h3>
              <div className="h-28 bg-gradient-to-r from-bg-primary to-bg-secondary flex items-center justify-center relative overflow-hidden">
                <svg viewBox="0 0 400 80" className="w-full h-full">
                  {/* Grid lines */}
                  <defs>
                    <pattern id="grid" width="40" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 20" fill="none" stroke="#ffffff" strokeWidth="0.3" opacity="0.2"/>
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                  
                  {/* Horizontal reference lines */}
                  <line x1="0" y1="20" x2="400" y2="20" stroke="#ffffff" strokeWidth="0.5" opacity="0.3" />
                  <line x1="0" y1="40" x2="400" y2="40" stroke="#ffffff" strokeWidth="0.5" opacity="0.3" />
                  <line x1="0" y1="60" x2="400" y2="60" stroke="#ffffff" strokeWidth="0.5" opacity="0.3" />
                  
                  {/* Main progress line */}
                  <path d="M0,40 Q100,20 200,40 T400,40" stroke="#10b981" strokeWidth="2" fill="none" className="animate-pulse" />
                  
                  {/* Data points */}
                  <circle cx="100" cy="30" r="3" fill="#ef4444" className="animate-bounce" />
                  <circle cx="200" cy="40" r="3" fill="#10b981" />
                  <circle cx="300" cy="30" r="3" fill="#10b981" className="animate-pulse" />
                  
                  {/* Labels */}
                  <text x="100" y="15" textAnchor="middle" className="fill-red-400" fontSize="6">Alert</text>
                  <text x="200" y="55" textAnchor="middle" className="fill-green-400" fontSize="6">Secure</text>
                  <text x="300" y="15" textAnchor="middle" className="fill-green-400" fontSize="6">Active</text>
                </svg>
              </div>
            </Card>
            
            {/* Calendar - Narrow right, secondary importance */}
            <Card className="col-span-3 h-44 hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-1">Calendar</h3>
              <div className="flex items-center justify-between mb-1">
                <button className="text-text-muted hover:text-text-primary text-xs">&lt;</button>
                <div className="text-xs text-text-secondary font-medium">December 2025</div>
                <button className="text-text-muted hover:text-text-primary text-xs">&gt;</button>
              </div>
              <div className="grid grid-cols-7 gap-px text-xs">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                  <div key={day} className="text-center text-text-muted font-medium text-xs">{day}</div>
                ))}
                {[30,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,1,2,3].map((day, i) => {
                  const isCurrentMonth = i > 0 && i < 32;
                  const isToday = day === 30 && isCurrentMonth;
                  return (
                    <div key={i} className={`text-center text-xs hover:bg-text-accent/20 transition-colors cursor-pointer ${
                      isToday ? 'bg-text-accent text-text-primary font-bold' : 
                      !isCurrentMonth ? 'text-text-muted' : 'text-text-secondary'
                    }`}>
                      {day}
                    </div>
                  );
                })}
              </div>
            </Card>
            
            {/* Row 2 & 3 - Mixed height cards for visual stability */}
            {/* Smart Contracts - Tall left anchor */}
            <Card className="col-span-3 row-span-3 h-96 hover:bg-bg-secondary/80 transition-all duration-300">
              <h3 className="text-text-secondary font-medium text-sm mb-3 flex items-center">
                Smart Contracts
                <div className="w-2 h-2 bg-text-success rounded-full ml-2 animate-pulse"></div>
              </h3>
              <div className="space-y-3">
                <div className="hover:bg-bg-primary/20 p-2 transition-colors cursor-pointer">
                  <div className="text-text-accent text-sm mb-1 flex items-center">
                    Time-Lock Contract
                    <span className="text-text-success text-xs ml-2">Active</span>
                  </div>
                  <div className="text-text-muted text-xs">Automated paper release with cryptographic locks.</div>
                </div>
                
                <div className="hover:bg-bg-primary/20 p-2 transition-colors cursor-pointer">
                  <div className="text-text-accent text-sm mb-1 flex items-center">
                    Access Control
                    <span className="text-text-success text-xs ml-2">Deployed</span>
                  </div>
                  <div className="text-text-muted text-xs">Role-based permissions and authentication.</div>
                </div>
                
                <div className="hover:bg-bg-primary/20 p-2 transition-colors cursor-pointer">
                  <div className="text-text-accent text-sm mb-1 flex items-center">
                    Audit Trail
                    <span className="text-text-success text-xs ml-2">Running</span>
                  </div>
                  <div className="text-text-muted text-xs">Immutable blockchain activity logging.</div>
                </div>
                
                <div className="hover:bg-bg-primary/20 p-2 transition-colors cursor-pointer">
                  <div className="text-text-accent text-sm mb-1 flex items-center">
                    Encryption Module
                    <span className="text-text-info text-xs ml-2">Secure</span>
                  </div>
                  <div className="text-text-muted text-xs">AES-256 encryption for all papers.</div>
                </div>
              </div>
            </Card>
            
            {/* System Analytics - Medium center */}
            <Card className="col-span-3 h-44 hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-2">System Analytics</h3>
              <div className="h-32 bg-gradient-to-br from-bg-primary to-bg-secondary flex items-center justify-center relative">
                <div className="w-16 h-16 border-2 border-text-info border-opacity-30 relative">
                  <div className="absolute inset-0 border-2 border-transparent border-t-text-info animate-spin"></div>
                </div>
                <div className="absolute top-1 right-2 text-text-info text-xs animate-pulse">Live</div>
              </div>
            </Card>
            
            {/* Active Users - Tall center-right anchor */}
            <Card className="col-span-3 row-span-3 h-96 hover:bg-bg-secondary/80 transition-all duration-300">
              <h3 className="text-text-secondary font-medium text-sm mb-3">Active Users</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-2 hover:bg-bg-primary/20 p-2 transition-colors cursor-pointer">
                  <div className="w-8 h-8 bg-text-info flex items-center justify-center text-xs font-bold animate-pulse">A</div>
                  <div className="flex-1">
                    <div className="text-text-primary text-sm">Admin Users</div>
                    <div className="text-text-muted text-xs">5 online</div>
                  </div>
                  <div className="w-2 h-2 bg-text-success rounded-full animate-pulse"></div>
                </div>
                
                <div className="flex items-center space-x-2 hover:bg-bg-primary/20 p-2 transition-colors cursor-pointer">
                  <div className="w-8 h-8 bg-text-accent flex items-center justify-center text-xs font-bold">E</div>
                  <div className="flex-1">
                    <div className="text-text-primary text-sm">Examiners</div>
                    <div className="text-text-muted text-xs">24 active</div>
                  </div>
                  <div className="w-2 h-2 bg-text-success rounded-full animate-pulse"></div>
                </div>
                
                <div className="flex items-center space-x-2 hover:bg-bg-primary/20 p-2 transition-colors cursor-pointer">
                  <div className="w-8 h-8 bg-text-warning flex items-center justify-center text-xs font-bold">S</div>
                  <div className="flex-1">
                    <div className="text-text-primary text-sm">Students</div>
                    <div className="text-text-muted text-xs">1,250 registered</div>
                  </div>
                  <div className="w-2 h-2 bg-text-warning rounded-full animate-pulse"></div>
                </div>
                
                <div className="flex items-center space-x-2 hover:bg-bg-primary/20 p-2 transition-colors cursor-pointer">
                  <div className="w-8 h-8 bg-text-success flex items-center justify-center text-xs font-bold">M</div>
                  <div className="flex-1">
                    <div className="text-text-primary text-sm">Monitors</div>
                    <div className="text-text-muted text-xs">12 supervising</div>
                  </div>
                  <div className="w-2 h-2 bg-text-success rounded-full animate-pulse"></div>
                </div>
              </div>
            </Card>
            
            {/* Performance Metrics - Compact right, secondary */}
            <Card className="col-span-3 h-44 hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-2">Performance</h3>
              <div className="flex justify-around items-center h-32">
                <div className="text-center hover:scale-110 transition-transform cursor-pointer">
                  <CircularProgress value={75} color="warning" size={50} />
                  <div className="text-text-warning text-xs mt-1">CPU 75%</div>
                </div>
                <div className="text-center hover:scale-110 transition-transform cursor-pointer">
                  <CircularProgress value={50} color="info" size={50} />
                  <div className="text-text-info text-xs mt-1">Memory 50%</div>
                </div>
              </div>
            </Card>
            
            {/* Row 3 - Detail cards at bottom */}
            {/* Security Status - Under analytics, detail level */}
            <Card className="col-span-3 h-48 hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-2 flex items-center">
                Security Status
                <div className="w-2 h-2 bg-text-success rounded-full ml-2 animate-pulse"></div>
              </h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-text-muted">Encryption Level</span>
                    <span className="text-text-success">AES-256</span>
                  </div>
                  <ProgressBar value={95} color="success" size="sm" />
                </div>
                
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-text-muted">Threat Detection</span>
                    <span className="text-text-info">Active</span>
                  </div>
                  <ProgressBar value={100} color="info" size="sm" />
                </div>
              </div>
            </Card>
            
            {/* Recent Activity - Bottom right, detail level */}
            <Card className="col-span-3 h-48 hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-2">Recent Activity</h3>
              <div className="space-y-2">
                <div className="text-text-accent text-xs hover:text-text-primary transition-colors cursor-pointer">
                  • Paper Generated: Math-101
                </div>
                <div className="text-text-muted text-xs hover:text-text-secondary transition-colors cursor-pointer">
                  • Contract deployed: CS-205
                </div>
                <div className="text-text-muted text-xs hover:text-text-secondary transition-colors cursor-pointer">
                  • Audit completed: PHY-301
                </div>
              </div>
              <div className="mt-3 bg-gradient-to-r from-text-accent/20 to-transparent p-2 hover:from-text-accent/30 transition-all cursor-pointer">
                <div className="text-text-accent text-xs">View all logs →</div>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;