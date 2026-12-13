import React from 'react';
import { CountUp } from './CountUp';

interface StatCardProps {
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
  /** Comparison or context line, e.g. "+3 vs last week". */
  hint?: React.ReactNode;
  tone?: 'default' | 'positive' | 'caution' | 'negative';
}

const tones = { default: 'text-ink', positive: 'text-positive', caution: 'text-caution', negative: 'text-negative' };

/** A label, one figure and its context. Nothing else. */
export const StatCard: React.FC<StatCardProps> = ({ label, value, decimals, suffix, hint, tone = 'default' }) => (
  <div data-reveal className="bg-surface border border-line rounded-xl shadow-card px-5 py-4">
    <div className="text-sm text-ink-2">{label}</div>
    <CountUp value={value} decimals={decimals} suffix={suffix} className={`block mt-2 text-2xl font-medium tabular-nums ${tones[tone]}`} />
    {hint && <div className="mt-1 text-xs text-ink-3">{hint}</div>}
  </div>
);

export default StatCard;
