import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddings = { none: '', sm: 'p-s3', md: 'p-s4', lg: 'p-s5' };

export const Card: React.FC<CardProps> = ({ children, className = '', padding = 'md' }) => (
  <div className={`bg-surface border border-line ${paddings[padding]} ${className}`}>{children}</div>
);

export default Card;
