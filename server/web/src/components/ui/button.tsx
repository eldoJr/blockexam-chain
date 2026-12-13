import React from 'react';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

const variants: Record<Variant, string> = {
  primary: 'bg-ink text-white hover:bg-ink/85 shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]',
  accent: 'bg-accent text-white hover:bg-accent-hover shadow-[inset_0_1px_0_rgb(255_255_255/0.14)]',
  secondary: 'bg-surface text-ink border border-line-strong hover:bg-raised shadow-card',
  ghost: 'text-ink-2 hover:text-ink hover:bg-raised',
  danger: 'bg-negative text-white hover:bg-negative/90',
};

const sizes = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-9 px-4 text-sm gap-2',
  lg: 'h-10 px-4 text-base gap-2',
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
    className={`inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap select-none transition-[background-color,color,border-color,transform] duration-150 ease-out active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${className}`}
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
