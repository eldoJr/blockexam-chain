import type React from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

export const NO_MOTION_QUERY = '(prefers-reduced-motion: no-preference)';

/**
 * Staggered entrance for every `[data-reveal]` descendant of `scope`.
 * Runs only when the user has no reduced-motion preference; otherwise
 * elements stay in their final state.
 */
export function useReveal(scope: React.RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_MOTION_QUERY, () => {
        gsap.from('[data-reveal]', {
          opacity: 0,
          y: 8,
          duration: 0.4,
          ease: 'power3.out',
          stagger: 0.04,
          clearProps: 'opacity,transform',
        });
      });
      return () => mm.revert();
    },
    { scope, dependencies: deps }
  );
}

export { gsap, useGSAP };
