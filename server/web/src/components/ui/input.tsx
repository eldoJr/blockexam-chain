import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-text-secondary mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted">
            {icon}
          </div>
        )}
        <input
          className={`w-full ${icon ? 'pl-10' : 'pl-3'} pr-3 py-2 bg-bg-secondary-dark border border-gray-600 text-text-primary placeholder-text-muted focus:outline-none focus:border-text-accent focus:ring-1 focus:ring-text-accent transition-all duration-200 ${className}`}
          {...props}
        />
      </div>
      {error && (
        <p className="mt-1 text-sm text-text-error">{error}</p>
      )}
    </div>
  );
};