import React from 'react';

export type Tone = 'neutral' | 'accent' | 'positive' | 'caution' | 'negative';

interface BadgeProps {
  children: React.ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}

const tones: Record<Tone, { box: string; dot: string }> = {
  neutral: { box: 'bg-raised text-ink-2', dot: 'bg-ink-3' },
  accent: { box: 'bg-accent-soft text-accent', dot: 'bg-accent' },
  positive: { box: 'bg-positive-soft text-positive', dot: 'bg-positive' },
  caution: { box: 'bg-caution-soft text-caution', dot: 'bg-caution' },
  negative: { box: 'bg-negative-soft text-negative', dot: 'bg-negative' },
};

/** Quiet status label: soft fill, toned text, optional dot. */
export const Badge: React.FC<BadgeProps> = ({ children, tone = 'neutral', dot = false, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 h-5 px-1.5 rounded-md text-xs font-medium whitespace-nowrap ${tones[tone].box} ${className}`}>
    {dot && <span aria-hidden className={`w-1.5 h-1.5 rounded-full ${tones[tone].dot}`} />}
    {children}
  </span>
);

export default Badge;
