import React, { useRef } from 'react';
import { Logo } from '../../components/ui/BrandMark';
import { SealedSheet } from '../../components/visual/SealedSheet';
import { useReveal } from '../../lib/motion';

/** Illustration only: the sign-in page is public, so it shows no real paper. */
const featured = { code: 'MATH-101', subject: 'Calculus I', questions: 40, hash: '0x9f2c4a1b7de35c08a6b19e4f2d7c80a3b5e16f94c2d8a07b3e51f6a9c4d20b81' };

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
            Each paper is encrypted the moment it is generated and its key is split between five custodians. A smart contract releases it at the exam time, and not a second earlier. Every attempt to open it is written to the chain.
          </p>
        </div>
      </aside>
    </div>
  );
};

export default AuthLayout;
