import React from 'react';

interface SectionProps {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** When true, renders in an elevated card container. */
  elevated?: boolean;
  divider?: boolean;
}

export const Section: React.FC<SectionProps> = ({
  title,
  description,
  actions,
  children,
  className = '',
  elevated = false,
  divider = false,
}) => (
  <section
    className={`${divider ? 'pt-7 section-divider' : ''} ${className}`}
  >
    {(title || actions) && (
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3.5">
        <div className="space-y-0.5 min-w-0">
          {title && (
            <h2 className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-foreground m-0">
              {title}
            </h2>
          )}
          {description && (
            <p className="text-[13px] text-muted-foreground m-0">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {actions}
          </div>
        )}
      </div>
    )}
    {elevated ? (
      <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-xs">
        {children}
      </div>
    ) : (
      children
    )}
  </section>
);

export default Section;
