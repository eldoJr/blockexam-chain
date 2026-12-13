import React from 'react';
import { Lock, LockOpen } from 'lucide-react';
import { shortHash } from '../../data/format';

interface SealProps {
  hash: string;
  sealed?: boolean;
  className?: string;
}

/**
 * Signature detail: a paper's seal line, lock glyph plus hash fingerprint.
 * Used wherever a specific paper is referenced.
 */
export const Seal: React.FC<SealProps> = ({ hash, sealed = true, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 font-mono text-xs text-ink-3 ${className}`} title={hash}>
    {sealed ? <Lock size={12} strokeWidth={1.75} aria-label="Sealed" /> : <LockOpen size={12} strokeWidth={1.75} aria-label="Unsealed" />}
    {shortHash(hash)}
  </span>
);

export default Seal;
