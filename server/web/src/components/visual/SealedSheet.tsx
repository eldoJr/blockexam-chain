import React from 'react';
import { Lock } from 'lucide-react';
import logo from '../../assets/images/logo.png';
import { shortHash } from '../../data/format';

interface SealedSheetProps {
  code: string;
  subject: string;
  questions: number;
  hash: string;
  className?: string;
}

/**
 * A question paper rendered as a physical sheet: printed header, unreadable
 * body and an embossed seal across it. The product's one recurring object.
 */
export const SealedSheet: React.FC<SealedSheetProps> = ({ code, subject, questions, hash, className = '' }) => (
  <div className={`relative ${className}`} aria-hidden>
    {/* sheets underneath, for weight */}
    <div className="absolute inset-x-3 -bottom-2 h-full rounded-lg bg-white border border-line shadow-card" />
    <div className="absolute inset-x-1.5 -bottom-1 h-full rounded-lg bg-white border border-line shadow-card" />

    <div className="relative rounded-lg bg-white border border-line-strong shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_24px_-12px_rgb(0_0_0/0.18)] px-5 pt-4 pb-5 overflow-hidden">
      <div className="flex items-start justify-between">
        <div>
          <div className="font-mono text-2xs text-ink-3">{code}</div>
          <div className="text-sm font-medium text-ink mt-0.5">{subject}</div>
        </div>
        <img src={logo} alt="" className="w-4 h-4 opacity-60" />
      </div>
      <div className="mt-1 text-2xs text-ink-3">{questions} questions · 3 hours</div>

      {/* paper body: lines of text that cannot be read */}
      <div className="mt-4 space-y-2 blur-[1.5px] select-none">
        {[92, 78, 85, 64, 88, 70, 81, 56].map((w, i) => (
          <div key={i} className="flex items-center gap-2">
            {i % 3 === 0 && <span className="w-3 h-1.5 rounded-sm bg-ink/25" />}
            <span className="h-1.5 rounded-sm bg-ink/10" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>

      {/* embossed seal */}
      <div className="absolute right-5 bottom-4 w-[72px] h-[72px] rounded-full border border-accent/40 bg-accent-soft/80 rotate-[-8deg] flex flex-col items-center justify-center text-accent shadow-[inset_0_0_0_4px_rgb(255_255_255/0.7),inset_0_0_0_5px_rgb(40_72_200/0.25)]">
        <Lock size={14} strokeWidth={1.75} />
        <span className="mt-0.5 text-2xs font-medium">Sealed</span>
        <span className="font-mono text-[9px] leading-3 opacity-80">{shortHash(hash, 4, 3)}</span>
      </div>
    </div>
  </div>
);

export default SealedSheet;
