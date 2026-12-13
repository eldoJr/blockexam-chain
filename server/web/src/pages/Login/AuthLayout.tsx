import React, { useRef } from 'react';
import { Logo } from '../../components/ui/BrandMark';
import { SealedSheet } from '../../components/visual/SealedSheet';
import { papers } from '../../data/mock';
import { formatDateTime } from '../../data/format';
import { useReveal } from '../../lib/motion';

const featured = papers[0];

/** Split sign-in layout: form on a light surface, a sealed paper on charcoal. */
export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);

  return (
    <div ref={ref} className="min-h-screen bg-surface grid lg:grid-cols-[minmax(480px,1fr)_1.1fr]">
      <div className="flex flex-col px-s5 sm:px-16 py-s5">
        <div data-reveal>
          <Logo />
        </div>

        <div className="flex-1 flex items-center">
          <div className="w-full max-w-[380px] mx-auto lg:mx-0 lg:ml-[10%] py-s5">{children}</div>
        </div>

        <div data-reveal className="flex items-center justify-between gap-s4 text-xs text-ink-2">
          <span>© 2026 TechMoz</span>
          <span>Unauthorized access is prohibited and logged</span>
        </div>
      </div>

      {/* Charcoal panel: dark scheme for its own tokens, light paper on top. */}
      <aside className="[color-scheme:dark] hidden lg:flex relative bg-sidebar text-ink overflow-hidden flex-col justify-center items-center px-16">
        <div aria-hidden className="absolute inset-y-0 left-0 w-1 bg-accent" />
        <div aria-hidden className="absolute inset-0 [background-image:linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] [background-size:100%_32px] opacity-60" />
        <div data-reveal className="[color-scheme:light] relative w-full max-w-[380px]">
          <SealedSheet code={featured.code} subject={featured.subject} questions={featured.questions} hash={featured.hash} />
        </div>
        <div data-reveal className="relative mt-16 max-w-[420px]">
          <p className="text-xl font-semibold text-ink [text-wrap:balance]">Sealed at generation. Opened only at exam time.</p>
          <p className="mt-s3 text-sm text-ink-2 [text-wrap:pretty]">
            {featured.code} opens {formatDateTime(featured.unlockAt)}. Until then no examiner, administrator or developer can read it, and every attempt is written to the chain.
          </p>
        </div>
      </aside>
    </div>
  );
};

export default AuthLayout;
