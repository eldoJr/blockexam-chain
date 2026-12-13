import React from 'react';

/** "strong" is the sealed / locked state: a solid dark tag. */
export type Tone = 'neutral' | 'strong' | 'positive' | 'caution' | 'negative';

interface BadgeProps {
  children: React.ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}

const tones: Record<Tone, { box: string; dot: string }> = {
  neutral: { box: 'bg-raised text-ink-2', dot: 'bg-ink-3' },
  strong: { box: 'bg-ink text-on-ink', dot: 'bg-on-ink' },
  positive: { box: 'bg-positive-soft text-positive', dot: 'bg-positive' },
  caution: { box: 'bg-caution-soft text-caution', dot: 'bg-caution' },
  negative: { box: 'bg-negative-soft text-negative', dot: 'bg-negative' },
};

/** Square status tag. The text always names the state, so color is never the only signal. */
export const Badge: React.FC<BadgeProps> = ({ children, tone = 'neutral', dot = false, className = '' }) => (
  <span className={`inline-flex items-center gap-2 h-6 px-2 text-xs font-semibold whitespace-nowrap ${tones[tone].box} ${className}`}>
    {dot && <span aria-hidden className={`w-1.5 h-1.5 rounded-full ${tones[tone].dot}`} />}
    {children}
  </span>
);

export default Badge;
