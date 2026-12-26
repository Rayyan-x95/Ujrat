import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  variant?: 'default' | 'ghost' | 'elevated' | 'bezel';
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  padding = 'none',
  variant = 'default',
  ...props
}) => {
  const paddingStyles: Record<NonNullable<CardProps['padding']>, string> = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  };

  const variantStyles: Record<NonNullable<CardProps['variant']>, string> = {
    default: 'bg-card border border-border rounded-lg shadow-xs',
    ghost: 'bg-surface/65 border border-border-subtle rounded-lg',
    elevated: 'bg-card border border-border rounded-xl shadow-sm',
    bezel: 'bg-card border border-border rounded-xl shadow-sm ring-1 ring-black/[0.03]',
  };

  return (
    <div
      className={`${variantStyles[variant]} ${paddingStyles[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

interface MetricProps {
  label: string;
  value: string;
  hint?: string | undefined;
}

export const Metric: React.FC<MetricProps> = ({ label, value, hint }) => (
  <div className="flex flex-col gap-1.5 min-w-0">
    <p className="text-[12px] font-medium text-muted-foreground m-0 truncate">
      {label}
    </p>
    <p className="tabular-amount text-[24px] font-semibold tracking-[-0.03em] text-foreground m-0 leading-none">
      {value}
    </p>
    {hint && (
      <p className="text-[11.5px] text-muted-foreground m-0 truncate">
        {hint}
      </p>
    )}
  </div>
);

export default Card;
