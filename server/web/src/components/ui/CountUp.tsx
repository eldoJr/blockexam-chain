import React, { useRef } from 'react';
import { gsap, useGSAP, NO_MOTION_QUERY } from '../../lib/motion';

interface CountUpProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

/** Number that tweens to `value` with GSAP, starting from its previous value. Static under reduced motion. */
export const CountUp: React.FC<CountUpProps> = ({ value, decimals = 0, suffix = '', className }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const fromRef = useRef(0);
  const format = (n: number) =>
    n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(NO_MOTION_QUERY, () => {
        const state = { n: fromRef.current };
        fromRef.current = value;
        gsap.to(state, {
          n: value,
          duration: 1,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = format(state.n);
          },
          onComplete: () => {
            el.textContent = format(value);
          },
        });
      });
      return () => mm.revert();
    },
    { dependencies: [value, decimals, suffix] }
  );

  return (
    <span ref={ref} className={className}>
      {format(value)}
    </span>
  );
};

export default CountUp;
