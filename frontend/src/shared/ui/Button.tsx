import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'obsidian' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  ref?: React.Ref<HTMLButtonElement> | undefined;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconRight,
  children,
  className = '',
  disabled,
  ref,
  ...props
}) => {
  const baseStyles =
    'group inline-flex items-center justify-center font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer tracking-[-0.005em]';

  const variantStyles: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-primary text-primary-foreground hover:bg-primary-hover border border-transparent shadow-xs',
    obsidian:
      'bg-[#13161B] text-white hover:bg-[#232730] border border-transparent shadow-xs',
    secondary:
      'bg-secondary text-secondary-foreground hover:bg-surface-raised border border-border/80',
    outline:
      'border border-border bg-card text-foreground hover:bg-surface/80 hover:border-foreground/20 shadow-xs',
    ghost:
      'text-muted-foreground hover:bg-surface-raised/75 hover:text-foreground border border-transparent',
    danger:
      'bg-destructive text-white hover:bg-destructive/90 shadow-xs border border-transparent',
    link:
      'text-primary underline-offset-4 hover:underline p-0 h-auto border border-transparent active:scale-100',
  };

  const sizeStyles: Record<NonNullable<ButtonProps['size']>, string> = {
    xs: 'h-7 px-2.5 text-[12px] gap-1 rounded-md',
    sm: 'h-8 px-3 text-[12.5px] gap-1.5 rounded-lg',
    md: 'h-9 px-3.5 text-[13px] gap-2 rounded-lg',
    lg: 'h-10 px-4.5 text-[13.5px] gap-2 rounded-lg',
  };

  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={`${baseStyles} ${variantStyles[variant]} ${variant !== 'link' ? sizeStyles[size] : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
      ) : (
        icon && <span className="shrink-0 inline-flex items-center justify-center">{icon}</span>
      )}
      {children}
      {!loading && iconRight && (
        <span className="shrink-0 inline-flex items-center justify-center">{iconRight}</span>
      )}
    </button>
  );
};

export default Button;
