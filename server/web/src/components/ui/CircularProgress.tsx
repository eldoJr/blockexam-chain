import React from 'react';

interface CircularProgressProps {
  value: number;
  size?: number;
  color?: 'primary' | 'success' | 'warning' | 'error' | 'info';
  showValue?: boolean;
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
  value,
  size = 60,
  color = 'primary',
  showValue = true
}) => {
  const colorClasses = {
    primary: 'text-text-accent',
    success: 'text-text-success',
    warning: 'text-text-warning',
    error: 'text-text-error',
    info: 'text-text-info'
  };

  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-bg-primary-dark"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${colorClasses[color]} transition-all duration-300`}
          strokeLinecap="round"
        />
      </svg>
      {showValue && (
        <div className={`absolute inset-0 flex items-center justify-center ${colorClasses[color]} text-sm font-medium`}>
          {value}
        </div>
      )}
    </div>
  );
};