import React, { useId } from 'react';

interface BrandMarkProps {
  className?: string;
  /** "brand": sheet in text color, seal strip in accent red. "mono": everything in currentColor. */
  tone?: 'brand' | 'mono';
  title?: string;
}

/**
 * BlockExam mark: an exam sheet with a folded corner, sealed by a strip of
 * three blocks. Drawn on a 32-unit grid with square corners; colors come
 * from tokens so it adapts to light, dark and forced-colors modes.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-6 h-6', tone = 'brand', title }) => {
  const id = useId().replace(/:/g, '');
  const cut = `be-cut-${id}`;
  return (
    <svg viewBox="0 0 32 32" className={`shrink-0 ${className}`} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <mask id={cut} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
          <rect width="32" height="32" fill="#fff" />
          <rect x="0" y="15" width="32" height="8" fill="#000" />
          <rect x="17.75" y="0" width="14.25" height="11.25" fill="#000" />
        </mask>
      </defs>
      <g fill="currentColor">
        <path d="M7 3H19.25L26 9.75V29H7Z" mask={`url(#${cut})`} />
        <path d="M19.25 3.5V9.75H25.5Z" fillOpacity="0.45" />
      </g>
      <g className={tone === 'brand' ? 'fill-accent' : 'fill-current'}>
        <rect x="3" y="16.5" width="8" height="5" />
        <rect x="12.5" y="16.5" width="7" height="5" />
        <rect x="21" y="16.5" width="8" height="5" />
      </g>
    </svg>
  );
};

interface LogoProps {
  className?: string;
  /** Show "by TechMoz" under the product name. */
  byline?: boolean;
  size?: 'sm' | 'md';
}

/** Horizontal lockup: mark plus live-text wordmark, so it uses the system font tokens. */
export const Logo: React.FC<LogoProps> = ({ className = '', byline = true, size = 'md' }) => (
  <span className={`inline-flex items-center gap-s2 text-ink ${className}`}>
    <BrandMark className={size === 'sm' ? 'w-6 h-6' : 'w-8 h-8'} />
    <span className="leading-none">
      <span className={`block font-bold tracking-[-0.01em] ${size === 'sm' ? 'text-base' : 'text-lg'}`}>BlockExam</span>
      {byline && <span className="block mt-1 text-2xs text-ink-3">by TechMoz</span>}
    </span>
  </span>
);

export default BrandMark;
