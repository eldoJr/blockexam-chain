import React from 'react';

interface CircularProgressProps {
  value: number;
  size?: number;
  label?: string;
  /** Arc turns caution / negative above these thresholds. */
  warnAt?: number;
  dangerAt?: number;
}

/** Thin neutral ring meter. Only the filled arc carries color, and only when it matters. */
export const CircularProgress: React.FC<CircularProgressProps> = ({ value, size = 64, label, warnAt = 75, dangerAt = 90 }) => {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(100, Math.max(0, value));
  const arc = v >= dangerAt ? 'stroke-negative' : v >= warnAt ? 'stroke-caution' : 'stroke-ink';
  return (
    <div className="relative inline-flex items-center justify-center" role="meter" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-raised" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          className={`${arc} transition-[stroke-dashoffset] duration-500 ease-out`}
        />
      </svg>
      <span className="absolute text-sm font-semibold tabular-nums text-ink">{Math.round(v)}%</span>
    </div>
  );
};

export default CircularProgress;
