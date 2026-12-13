import React from 'react';

interface ProgressBarProps {
  value: number;
  tone?: 'accent' | 'ink' | 'positive' | 'caution' | 'negative';
  label?: string;
  className?: string;
}

const tones = { accent: 'bg-accent', ink: 'bg-ink', positive: 'bg-positive', caution: 'bg-caution', negative: 'bg-negative' };

export const ProgressBar: React.FC<ProgressBarProps> = ({ value, tone = 'accent', label, className = '' }) => {
  const v = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`h-1.5 w-full rounded-full bg-raised overflow-hidden ${className}`}
    >
      <div className={`h-full rounded-full origin-left ${tones[tone]} transition-transform duration-500 ease-out`} style={{ transform: `scaleX(${v / 100})` }} />
    </div>
  );
};

export default ProgressBar;
