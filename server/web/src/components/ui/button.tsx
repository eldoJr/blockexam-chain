import React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

// Primary is the one red element on a screen. Secondary is an outlined neutral.
const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-on hover:bg-accent-hover',
  secondary: 'bg-surface text-ink border border-ink hover:bg-raised',
  ghost: 'text-ink-2 hover:text-ink hover:bg-raised',
  danger: 'bg-negative text-on-ink hover:bg-negative/90',
};

const sizes = {
  sm: 'h-8 px-4 text-sm gap-2',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    className={`inline-flex items-center justify-center font-semibold whitespace-nowrap select-none transition-[background-color,color,border-color,transform] duration-150 ease-out active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${className}`}
    {...props}
  >
    {loading ? (
      <span aria-hidden className="w-3.5 h-3.5 rounded-full border-[1.5px] border-current border-t-transparent motion-safe:animate-spin" />
    ) : (
      icon
    )}
    {children}
  </button>
);

export default Button;
