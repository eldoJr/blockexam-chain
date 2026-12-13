import React, { useRef } from 'react';
import logo from '../../assets/images/logo.png';
import { SealedSheet } from '../../components/visual/SealedSheet';
import { papers } from '../../data/mock';
import { formatDateTime } from '../../data/format';
import { useReveal } from '../../lib/motion';

const featured = papers[0];

/** Split sign-in layout: form on the left, a sealed paper on the right. */
export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);

  return (
    <div ref={ref} className="min-h-screen bg-canvas grid lg:grid-cols-[minmax(440px,1fr)_1.15fr]">
      <div className="flex flex-col px-8 sm:px-14 py-8">
        <div data-reveal className="flex items-center gap-2.5">
          <img src={logo} alt="" className="w-5 h-5" />
          <span className="text-[15px] font-semibold text-ink">TechMoz</span>
          <span className="text-[15px] text-ink-3">BlockExam</span>
        </div>

        <div className="flex-1 flex items-center">
          <div className="w-full max-w-[360px] mx-auto lg:mx-0 lg:ml-[12%] py-12">{children}</div>
        </div>

        <div data-reveal className="flex items-center justify-between text-xs text-ink-3">
          <span>© 2026 TechMoz</span>
          <span>Unauthorized access is prohibited and logged</span>
        </div>
      </div>

      <aside className="hidden lg:flex p-3">
        <div className="relative flex-1 rounded-2xl bg-[#eeeef1] border border-line overflow-hidden flex flex-col justify-center items-center px-12">
          {/* faint ruled lines, like a ledger page */}
          <div aria-hidden className="absolute inset-0 opacity-60 [background-image:linear-gradient(to_bottom,rgb(23_23_23/0.045)_1px,transparent_1px)] [background-size:100%_32px]" />
          <div data-reveal className="relative w-full max-w-[380px]">
            <SealedSheet code={featured.code} subject={featured.subject} questions={featured.questions} hash={featured.hash} />
          </div>
          <div data-reveal className="relative mt-12 max-w-[400px] text-center">
            <p className="text-xl text-ink [text-wrap:balance]">Sealed at generation. Opened only at exam time.</p>
            <p className="mt-2 text-sm text-ink-2 [text-wrap:pretty]">
              {featured.code} opens {formatDateTime(featured.unlockAt)}. Until then no examiner, administrator or developer can read it, and every attempt is written to the chain.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default AuthLayout;
