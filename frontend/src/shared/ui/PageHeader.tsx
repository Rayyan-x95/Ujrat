import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  actions,
  meta,
}) => (
  <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-border pb-5">
    <div className="space-y-1 min-w-0">
      {meta && (
        <div className="flex items-center gap-2 text-[11.5px] font-medium text-muted-foreground">
          {meta}
        </div>
      )}
      <h1 className="font-display text-[24px] sm:text-[26px] font-semibold tracking-[-0.025em] text-foreground m-0 leading-tight">
        {title}
      </h1>
      {description && (
        <p className="text-[13.5px] text-muted-foreground m-0 leading-relaxed max-w-2xl">
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        {actions}
      </div>
    )}
  </header>
);

export default PageHeader;
