import React, { useState, useEffect } from 'react';
import { Header } from '../../components/layout/header';
import { Sidebar } from '../../components/layout/sidebar';
import { Card } from '../../components/ui/card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { CircularProgress } from '../../components/ui/CircularProgress';
import DashboardHeader from './dashboardHeader';

export const Dashboard: React.FC = () => {
  const [count, setCount] = useState(0);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const days = [];
    
    // Previous month's trailing days
    const prevMonth = new Date(year, month - 1, 0);
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      days.push({ day: prevMonth.getDate() - i, isCurrentMonth: false, isPrevMonth: true });
    }
    
    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
      days.push({ day, isCurrentMonth: true, isPrevMonth: false });
    }
    
    // Next month's leading days (only fill to complete 5 rows max)
    const remainingCells = 35 - days.length; // 5 rows × 7 days = 35
    for (let day = 1; day <= remainingCells; day++) {
      days.push({ day, isCurrentMonth: false, isPrevMonth: false });
    }
    
    return days;
  };
  
  const navigateMonth = (direction: number) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
  };
  
  const isToday = (day: number, isCurrentMonth: boolean) => {
    const today = new Date();
    return isCurrentMonth && 
           day === today.getDate() && 
           currentDate.getMonth() === today.getMonth() && 
           currentDate.getFullYear() === today.getFullYear();
  };
  
  useEffect(() => {
    const target = 1247;
    let current = 0;
    
    const animate = () => {
      if (current < target - 3) {
        // Fast increment for most numbers
        current += Math.ceil((target - 3 - current) * 0.15);
        setCount(current);
        setTimeout(animate, 20);
      } else if (current < target) {
        // Very slow increment for last 3 numbers
        current += 1;
        setCount(current);
        setTimeout(animate, 1500); // 1.5 seconds for each of the last 3
      }
    };
    
    animate();
  }, []);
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
          <DashboardHeader />
          
          {/* Dashboard Content */}
          <div className="grid grid-cols-12 gap-4">
            {/* Row 1 - Top Priority Cards */}
            {/* AI Generated Papers - Dashboard metrics */}
            <Card className="col-span-3 h-60 hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-3 flex items-center">
                AI Papers
                <div className="w-2 h-2 bg-text-success rounded-full ml-2 animate-pulse"></div>
              </h3>
              <div className="space-y-3">
                
                <div className="hover:bg-bg-primary/20 p-2 transition-colors cursor-pointer">
                  <div className="text-text-accent text-sm mb-1 flex items-center justify-between">
                    Total Papers
                    <span className="text-text-primary text-3xl font-bold">{Math.floor(count).toLocaleString()}</span>
                  </div>
                  <div className="text-text-muted text-xs">Encrypted & secured</div>
                </div>
                
              </div>
            </Card>
            
            {/* Blockchain Progress - Adjusted width for new AI Papers layout */}
            <Card className="col-span-6 h-60 hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-2">Blockchain Progress</h3>
              <div className="h-48 bg-gradient-to-r from-bg-primary to-bg-secondary flex items-center justify-center relative overflow-hidden">
                <svg viewBox="0 0 400 100" className="w-full h-full">
                  {/* Enhanced grid */}
                  <defs>
                    <pattern id="grid" width="20" height="10" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 10" fill="none" stroke="#ffffff" strokeWidth="0.2" opacity="0.15"/>
                    </pattern>
                    <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.8"/>
                      <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.6"/>
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.8"/>
                    </linearGradient>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                  
                  {/* Reference lines */}
                  <line x1="0" y1="25" x2="400" y2="25" stroke="#ffffff" strokeWidth="0.3" opacity="0.2" />
                  <line x1="0" y1="50" x2="400" y2="50" stroke="#ffffff" strokeWidth="0.5" opacity="0.3" />
                  <line x1="0" y1="75" x2="400" y2="75" stroke="#ffffff" strokeWidth="0.3" opacity="0.2" />
                  
                  {/* Enhanced progress area */}
                  <path d="M0,60 Q80,30 160,50 T320,45 L400,40 L400,100 L0,100 Z" fill="url(#progressGradient)" opacity="0.3" />
                  
                  {/* Main progress line */}
                  <path d="M0,60 Q80,30 160,50 T320,45 L400,40" stroke="url(#progressGradient)" strokeWidth="3" fill="none" className="animate-pulse" />
                  
                  {/* Enhanced data points */}
                  <circle cx="80" cy="35" r="4" fill="#ef4444" className="animate-bounce" />
                  <circle cx="160" cy="50" r="4" fill="#10b981" />
                  <circle cx="240" cy="42" r="4" fill="#3b82f6" className="animate-pulse" />
                  <circle cx="320" cy="45" r="4" fill="#8b5cf6" />
                  
                  {/* Status labels */}
                  <text x="80" y="20" textAnchor="middle" className="fill-red-400" fontSize="8" fontWeight="bold">Alert</text>
                  <text x="160" y="70" textAnchor="middle" className="fill-green-400" fontSize="8" fontWeight="bold">Secure</text>
                  <text x="240" y="25" textAnchor="middle" className="fill-blue-400" fontSize="8" fontWeight="bold">Active</text>
                  <text x="320" y="70" textAnchor="middle" className="fill-purple-400" fontSize="8" fontWeight="bold">Synced</text>
                  
                  {/* Progress percentage */}
                  <text x="350" y="15" className="fill-white" fontSize="10" fontWeight="bold" opacity="0.8">87%</text>
                </svg>
              </div>
            </Card>
            
            {/* Calendar - Functional calendar */}
            <Card className="col-span-3 h-60 hover:bg-bg-secondary/80 transition-colors">
              <h3 className="text-text-secondary font-medium text-sm mb-1">Calendar</h3>
              <div className="flex items-center justify-between mb-2">
                <button 
                  onClick={() => navigateMonth(-1)}
                  className="text-text-muted hover:text-text-primary text-sm px-2 py-1 hover:bg-bg-primary/20 rounded transition-colors"
                >
                  ‹
                </button>
                <div className="text-xs text-text-secondary font-medium">
                  {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </div>
                <button 
                  onClick={() => navigateMonth(1)}
                  className="text-text-muted hover:text-text-primary text-sm px-2 py-1 hover:bg-bg-primary/20 rounded transition-colors"
                >
                  ›
                </button>
              </div>
              <div className="grid grid-cols-7 gap-px text-xs">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                  <div key={day} className="text-center text-text-muted font-medium text-xs p-1">{day}</div>
                ))}
                {getDaysInMonth(currentDate).map((dayObj, i) => (
                  <div 
                    key={i} 
                    className={`text-center text-xs p-1 hover:bg-text-accent/20 transition-colors cursor-pointer rounded ${
                      isToday(dayObj.day, dayObj.isCurrentMonth) 
                        ? 'bg-text-accent text-text-primary font-bold' 
                        : !dayObj.isCurrentMonth 
                        ? 'text-text-muted' 
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    {dayObj.day}
                  </div>
                ))}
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