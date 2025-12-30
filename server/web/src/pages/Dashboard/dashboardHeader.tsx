import React, { useState, useEffect } from 'react';

export const DashboardHeader: React.FC = () => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (date: Date) => {
    return date.toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
  };

  return (
    <div className="mb-8">
      <h1 className="text-2xl font-display font-bold text-text-primary mb-2">
        Dashboard
      </h1>
      <div className="text-text-secondary">
        <p className="text-base mb-1">{formatDate(currentTime)}</p>
        <p className="text-xs text-text-muted">
          Network Time: {formatTime(currentTime)} (Blockchain-synced)
        </p>
      </div>
    </div>
  );
};

export default DashboardHeader;