import React from 'react';

interface ProgressBarProps {
  value: number;
  color?: 'primary' | 'success' | 'warning' | 'error' | 'info';
  size?: 'sm' | 'md' | 'lg';
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  color = 'primary',
  size = 'md'
}) => {
  const colorClasses = {
    primary: 'bg-text-accent',
    success: 'bg-text-success',
    warning: 'bg-text-warning',
    error: 'bg-text-error',
    info: 'bg-text-info'
  };

  const sizeClasses = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3'
  };

  return (
    <div className={`w-full bg-bg-primary-dark ${sizeClasses[size]}`}>
      <div 
        className={`${colorClasses[color]} ${sizeClasses[size]} transition-all duration-300`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
};