import React from 'react';
import { Lock } from 'lucide-react';
import { BrandMark } from '../ui/BrandMark';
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
 * body and a red seal stamped across it. The product's one recurring object.
 */
export const SealedSheet: React.FC<SealedSheetProps> = ({ code, subject, questions, hash, className = '' }) => (
  <div className={`relative ${className}`} aria-hidden>
    {/* sheets underneath, for weight */}
    <div className="absolute inset-x-3 -bottom-2 h-full bg-surface border border-line shadow-card" />
    <div className="absolute inset-x-1.5 -bottom-1 h-full bg-surface border border-line shadow-card" />

    <div className="relative bg-surface border border-line-strong shadow-sheet px-s4 pt-s3 pb-s4 overflow-hidden">
      <div className="h-1 -mx-s4 -mt-s3 mb-s3 bg-ink" />
      <div className="flex items-start justify-between">
        <div>
          <div className="font-mono text-2xs text-ink-3">{code}</div>
          <div className="text-sm font-semibold text-ink mt-0.5">{subject}</div>
        </div>
        <BrandMark tone="mono" className="w-4 h-4 text-ink-3" />
      </div>
      <div className="mt-s1 text-2xs text-ink-3">{questions} questions · 3 hours</div>

      {/* paper body: lines of text that cannot be read */}
      <div className="mt-s3 space-y-2 blur-[1.5px] select-none">
        {[92, 78, 85, 64, 88, 70, 81, 56].map((w, i) => (
          <div key={i} className="flex items-center gap-s2">
            {i % 3 === 0 && <span className="w-3 h-1.5 bg-ink/25" />}
            <span className="h-1.5 bg-ink/10" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>

      {/* stamped seal */}
      <div className="absolute right-s4 bottom-s3 w-[76px] h-[76px] rounded-full rotate-[-8deg] flex flex-col items-center justify-center text-accent border-2 border-accent/80 bg-surface/85 shadow-[inset_0_0_0_3px_var(--surface),inset_0_0_0_4px_color-mix(in_oklab,var(--accent)_45%,transparent)]">
        <Lock size={14} strokeWidth={2} />
        <span className="mt-0.5 text-2xs font-bold">Sealed</span>
        <span className="font-mono text-[9px] leading-3">{shortHash(hash, 4, 3)}</span>
      </div>
    </div>
  </div>
);

export default SealedSheet;
