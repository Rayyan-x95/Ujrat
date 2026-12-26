import { formatCurrency } from '@/shared/utils/currency';
import {
  ArrowRight,
  CheckCircle2,
  X,
  AlertCircle,
  BarChart3,
  Table as TableIcon,
} from 'lucide-react';

export interface SetupStep {
  done: boolean;
  title: string;
  description: string;
  cta: string;
  path: string;
}

export interface KpiItem {
  label: string;
  value: string;
  sub: string;
  subClassName?: string | undefined;
  path: string;
}

export interface AgingBucket {
  label: string;
  value: number;
  urgent: boolean;
  barClass: string;
}

export interface ChartPoint {
  x: number;
  y: number;
  xPct: number;
  yPct: number;
  value: number;
  label: string;
}

export interface AttentionAction {
  label: string;
  count: number;
}

export interface DashboardActivity {
  id: string;
  action: string;
  created_at: string;
}

const ACTION_LABELS: Record<string, { title: string; description: string; path: string }> = {
  'Proposal Sent': {
    title: 'Proposals awaiting response',
    description: 'Clients are reviewing your proposals',
    path: '/projects',
  },
  'Contract Sent': {
    title: 'Contracts pending signature',
    description: 'Awaiting client approval',
    path: '/projects',
  },
  'In Progress': {
    title: 'Active deliverables',
    description: 'Projects currently in production',
    path: '/projects',
  },
  'Invoice Shared': {
    title: 'Invoices awaiting payment',
    description: 'Payment pending from clients',
    path: '/invoices',
  },
};

function formatCompactINR(n: number): string {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `₹${Math.round(n)}`;
}

export function DashboardHeader({
  dateLabel,
  greeting,
  firstName,
  subtitle,
  upiId,
  onOpenBanking,
}: {
  dateLabel: string;
  greeting: string;
  firstName: string;
  subtitle: string;
  upiId: string | null | undefined;
  onOpenBanking: () => void;
}) {
  return (
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1">
          <p className="text-[11.5px] font-medium text-muted-foreground select-none m-0">
            {dateLabel}
          </p>
          <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-foreground tracking-[-0.03em] leading-tight m-0">
            {greeting}, {firstName}
          </h1>
          <p className="text-[13.5px] text-muted-foreground m-0">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {upiId && (
            <button
              type="button"
              onClick={onOpenBanking}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-[12px] text-foreground shadow-2xs hover:border-foreground/20 transition-colors cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
              <span className="font-mono text-foreground">{upiId}</span>
            </button>
          )}
        </div>
      </header>
  );
}

export function UpiBanner({ onOpenBannerBanking }: { onOpenBannerBanking: () => void }) {
  return (
        <button
          type="button"
          onClick={onOpenBannerBanking}
          className="w-full flex items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning-subtle px-4 py-3 text-left cursor-pointer group transition-colors hover:border-warning/50"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="h-4 w-4 text-warning shrink-0" />
            <span className="text-[13px] font-medium text-foreground truncate">
              Add UPI ID to enable QR payments
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-warning shrink-0">
            Configure
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
  );
}

export function OnboardingChecklist({
  steps,
  onDismiss,
  onNavigate,
}: {
  steps: SetupStep[];
  onDismiss: () => void;
  onNavigate: (path: string) => void;
}) {
  return (
        <section className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border-subtle bg-surface/50">
            <div>
              <h2 className="font-display text-[14.5px] font-semibold text-foreground m-0">
                Complete your workspace setup in 3 steps
              </h2>
              <p className="text-[12.5px] text-muted-foreground m-0 mt-0.5">
                Clients, signed agreements with acceptance trails, and direct zero-fee UPI invoicing.
              </p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-surface-raised transition-colors cursor-pointer shrink-0"
              title="Dismiss guide"
              aria-label="Dismiss guide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="divide-y divide-border-subtle">
            {steps.map((step, i) => (
              <button
                key={step.title}
                type="button"
                onClick={() => onNavigate(step.path)}
                className="group flex w-full items-center gap-3.5 px-5 py-3.5 text-left cursor-pointer hover:bg-surface/40 transition-colors"
              >
                {step.done ? (
                  <CheckCircle2 className="h-4.5 w-4.5 text-success shrink-0" />
                ) : (
                  <span className="h-5 w-5 rounded-md border border-border bg-surface text-center text-[11px] font-mono leading-[18px] text-muted-foreground shrink-0">
                    {i + 1}
                  </span>
                )}
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-medium text-foreground">{step.title}</span>
                  <span className="block text-[12px] text-muted-foreground mt-0.5">{step.description}</span>
                </span>
                <span className="flex items-center gap-1 text-[12px] font-medium text-primary shrink-0">
                  {step.cta}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </section>
  );
}

export function KpiGrid({
  kpis,
  sparklinePath,
  outstandingRatio,
  onNavigate,
}: {
  kpis: KpiItem[];
  sparklinePath: string | null;
  outstandingRatio: number;
  onNavigate: (path: string) => void;
}) {
  return (
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.path)}
            className="group rounded-xl border border-border bg-card p-5 text-left cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-primary/30 hover:shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] transition-all min-w-0 flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-[12px] font-medium text-muted-foreground">{kpi.label}</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/45 opacity-45 sm:opacity-0 sm:group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
            </div>

            <div className="flex items-end justify-between gap-2 w-full">
              <span className="tabular-amount text-[26px] leading-none font-semibold text-foreground tracking-[-0.03em]">
                {kpi.value}
              </span>
              {/* Subtle data sparkline for financial cards */}
              {idx === 1 && sparklinePath && (
                <svg viewBox="0 0 64 22" className="h-5 w-14 text-success shrink-0" aria-hidden="true">
                  <path
                    d={sparklinePath}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              )}
              {idx === 0 && (
                <span
                  className="h-1.5 w-10 rounded-full bg-surface overflow-hidden flex shrink-0"
                  title={`${outstandingRatio}% of open + collected this month`}
                  aria-hidden="true"
                >
                  <span
                    className="h-full bg-primary rounded-full transition-[width] duration-300"
                    style={{ width: `${outstandingRatio}%` }}
                  />
                </span>
              )}
            </div>

            <span className={`block text-[11.5px] leading-snug truncate ${kpi.subClassName ?? 'text-muted-foreground'}`}>
              {kpi.sub}
            </span>
          </button>
        ))}
      </section>
  );
}

export function ReceivablesAging({
  buckets,
  total,
  onOpenInvoices,
}: {
  buckets: AgingBucket[];
  total: number;
  onOpenInvoices: () => void;
}) {
  return (
      <section className="rounded-xl border border-border bg-card px-5 py-3.5 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[12px] font-medium text-muted-foreground">Receivables aging breakdown</span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5" data-testid="aging-buckets">
            {buckets.map((bucket) => (
              <button
                key={bucket.label}
                type="button"
                onClick={onOpenInvoices}
                className="group inline-flex items-baseline gap-2 cursor-pointer"
              >
                <span className={`h-2 w-2 rounded-full self-center ${bucket.barClass}`} aria-hidden="true" />
                <span className="text-[12px] text-muted-foreground group-hover:text-foreground">
                  {bucket.label}
                </span>
                <span
                  className={`tabular-amount text-[13px] font-semibold ${
                    bucket.urgent ? 'text-destructive' : 'text-foreground'
                  }`}
                >
                  {formatCurrency(bucket.value)}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden flex">
          {total > 0 ? (
            buckets.map((b) =>
              b.value > 0 ? (
                <div
                  key={b.label}
                  className={`${b.barClass} h-full transition-[width] duration-300`}
                  style={{ width: `${Math.max(4, (b.value / total) * 100)}%` }}
                />
              ) : null
            )
          ) : (
            <span className="sr-only">No open receivables</span>
          )}
        </div>
      </section>
  );
}

export function RevenueChartPanel({
  range,
  view,
  onRangeChange,
  onViewChange,
  chartGradId,
  maxVal,
  points,
  linePath,
  areaPath,
  activePoint,
  hoveredIdx,
  onHover,
  rows,
  total,
}: {
  range: 'month' | 'week';
  view: 'chart' | 'table';
  onRangeChange: (range: 'month' | 'week') => void;
  onViewChange: (view: 'chart' | 'table') => void;
  chartGradId: string;
  maxVal: number;
  points: ChartPoint[];
  linePath: string;
  areaPath: string;
  activePoint: ChartPoint | undefined;
  hoveredIdx: number | null;
  onHover: (idx: number | null) => void;
  rows: Array<{ label: string; value: number }>;
  total: number;
}) {
  // Same viewBox geometry the parent uses to project chartPoints.
  const SVG_W = 640;
  const SVG_H = 190;
  const PAD_Y = 16;
  const PLOT_H = SVG_H - PAD_Y * 2;

  return (
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-[15px] font-semibold text-foreground m-0">
              Revenue collections
            </h2>
            <p className="text-[12px] text-muted-foreground m-0">
              {range === 'month' ? 'Trailing 8 months · Verified INR settlements' : 'Trailing 7 days · Daily settlement ledger'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Period read-out badge */}
            {activePoint && view === 'chart' && (
              <div className="hidden sm:flex items-center gap-2 rounded-lg border border-border-subtle bg-surface/65 px-2.5 py-1 text-[11.5px]">
                <span className="text-muted-foreground">{activePoint.label || 'Period'}:</span>
                <span className="tabular-amount font-semibold text-foreground">
                  {formatCurrency(activePoint.value)}
                </span>
              </div>
            )}

            {/* Chart / Table Toggle */}
            <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="Revenue display mode">
              <button
                type="button"
                aria-pressed={view === 'chart'}
                onClick={() => onViewChange('chart')}
                aria-label="Chart view"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  view === 'chart'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Chart
              </button>
              <button
                type="button"
                aria-pressed={view === 'table'}
                onClick={() => onViewChange('table')}
                aria-label="Table view"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  view === 'table'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" />
                Table
              </button>
            </div>

            {/* Range Switch */}
            <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="Revenue date range">
              <button
                type="button"
                aria-pressed={range === 'month'}
                onClick={() => onRangeChange('month')}
                className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  range === 'month'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                aria-pressed={range === 'week'}
                onClick={() => onRangeChange('week')}
                className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  range === 'week'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                7 Days
              </button>
            </div>
          </div>
        </div>

        {view === 'chart' ? (
          <div className="space-y-2">
            <div className="relative flex gap-3 items-stretch">
              {/* Compact Y-Axis */}
              <div className="hidden sm:flex flex-col justify-between py-2 text-right font-mono text-[10.5px] text-muted-foreground w-12 shrink-0 select-none">
                <span>{formatCompactINR(maxVal)}</span>
                <span>{formatCompactINR(maxVal * 0.5)}</span>
                <span>₹0</span>
              </div>

              {/* Full-Width Aligned SVG Area Chart + Crisp Circular Points */}
              <div className="relative flex-1 min-w-0 px-3 sm:px-5">
                <div className="relative h-44 w-full">
                  <svg
                    viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full overflow-visible"
                    role="img"
                    aria-label="Revenue collections chart"
                  >
                    <defs>
                      <linearGradient id={chartGradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>

                    {/* Dashed Gridlines */}
                    {[0, 0.5, 1].map((t) => {
                      const y = PAD_Y + t * PLOT_H;
                      return (
                        <line
                          key={t}
                          x1={0}
                          y1={y}
                          x2={SVG_W}
                          y2={y}
                          stroke="hsl(var(--border))"
                          strokeDasharray="3 4"
                          strokeWidth="1"
                          vectorEffect="non-scaling-stroke"
                        />
                      );
                    })}

                    {/* Area + Smooth Curve */}
                    {areaPath && <path d={areaPath} fill={`url(#${chartGradId})`} />}
                    {linePath && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke="hsl(var(--primary))"
                        strokeWidth="2.25"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </svg>

                  {/* Circular Points + Vertical Crosshair Hover Targets */}
                  {points.map((pt, idx) => {
                    const isActive = hoveredIdx === idx;
                    return (
                      <div
                        key={idx}
                        onMouseEnter={() => onHover(idx)}
                        onMouseLeave={() => onHover(null)}
                        style={{ left: `${pt.xPct}%` }}
                        className="absolute inset-y-0 -translate-x-1/2 w-10 flex flex-col items-center cursor-pointer"
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-3 w-px bg-primary/35 pointer-events-none"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          style={{ top: `${pt.yPct}%` }}
                          className={`absolute -translate-y-1/2 rounded-full bg-card border-2 border-primary transition-transform pointer-events-none ${
                            isActive ? 'h-3 w-3 scale-110 shadow-xs' : 'h-2 w-2'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* X-Axis Labels aligned strictly via matching xPct (thin on narrow phones) */}
                <div className="relative h-6 pt-1.5 font-mono text-[10.5px] text-muted-foreground select-none">
                  {points.map((pt, idx) => {
                    const hideOnMobile = points.length > 5 && idx % 2 === 1 && idx !== points.length - 1;
                    return (
                      <button
                        key={`${pt.label}-${idx}`}
                        type="button"
                        onMouseEnter={() => onHover(idx)}
                        onFocus={() => onHover(idx)}
                        onMouseLeave={() => onHover(null)}
                        onBlur={() => onHover(null)}
                        style={{ left: `${pt.xPct}%` }}
                        className={`absolute -translate-x-1/2 whitespace-nowrap px-1 rounded transition-colors cursor-pointer ${
                          hideOnMobile ? 'hidden sm:inline-block' : ''
                        } ${hoveredIdx === idx ? 'text-foreground font-semibold' : ''}`}
                      >
                        {pt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border-subtle overflow-hidden">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-border bg-surface/65 text-[11.5px] font-semibold text-muted-foreground">
                  <th className="px-4 py-2.5">Period</th>
                  <th className="px-4 py-2.5 text-right">Collected</th>
                  <th className="px-4 py-2.5 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {rows.map((row, idx) => {
                  const lbl = row.label;
                  const val = row.value;
                  const share = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
                  return (
                    <tr key={`${lbl}-${idx}`} className="hover:bg-surface/40">
                      <td className="px-4 py-2.5 font-medium text-foreground">{lbl}</td>
                      <td className="px-4 py-2.5 text-right tabular-amount font-medium text-foreground">
                        {formatCurrency(val)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-amount text-muted-foreground">
                        {share}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
  );
}

export function AttentionActivity({
  actions,
  total,
  activities,
  onNavigate,
}: {
  actions: AttentionAction[];
  total: number;
  activities: DashboardActivity[];
  onNavigate: (path: string) => void;
}) {
  return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
            <h2 className="font-display text-[14.5px] font-semibold text-foreground m-0">
              Needs Attention
            </h2>
            {total > 0 && (
              <span className="font-mono text-[11.5px] font-semibold text-primary bg-primary-subtle border border-primary/20 px-2 py-0.5 rounded-full">
                {total}
              </span>
            )}
          </div>

          {total > 0 ? (
            <div className="divide-y divide-border-subtle mt-1">
              {actions.map((item) => {
                const meta = ACTION_LABELS[item.label] ?? {
                  title: item.label,
                  description: 'Pipeline items',
                  path: '/projects',
                };
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onNavigate(meta.path)}
                    className="group flex w-full items-center gap-3 py-3.5 text-left cursor-pointer"
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13.5px] font-medium text-foreground group-hover:text-primary transition-colors">
                        {meta.title}
                      </span>
                      <span className="block text-[12px] text-muted-foreground mt-0.5">
                        {meta.description}
                      </span>
                    </span>
                    <span className="hidden sm:inline text-[11.5px] text-muted-foreground">
                      {item.label}
                    </span>
                    <span className="font-mono text-[15px] font-semibold tabular-amount text-foreground w-8 text-right">
                      {item.count}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/45 group-hover:text-primary group-hover:translate-x-0.5 transition shrink-0" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 flex items-center py-6">
              <p className="flex items-center gap-2.5 text-[13px] text-muted-foreground m-0">
                <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                All milestones clear — proposals, contracts, deliverables, and invoices are up to date.
              </p>
            </div>
          )}
        </section>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            <h2 className="font-display text-[14.5px] font-semibold text-foreground pb-3 border-b border-border-subtle m-0">
              Activity Feed
            </h2>
            {activities.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted-foreground leading-relaxed m-0">
                No recent activity. Updates appear as proposals, contracts, and invoices change state.
              </p>
            ) : (
              <div className="mt-1 divide-y divide-border-subtle max-h-60 overflow-y-auto pr-1">
                {activities.map((a) => (
                  <div key={a.id} className="flex items-baseline gap-3 py-2.5">
                    <span className="flex-1 min-w-0 text-[12.5px] text-foreground leading-snug">
                      {a.action}
                    </span>
                    <span className="shrink-0 text-[11px] font-mono tabular-amount text-muted-foreground">
                      {new Date(a.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            <h2 className="font-display text-[14.5px] font-semibold text-foreground pb-3 border-b border-border-subtle m-0">
              Quick Actions
            </h2>
            <div className="mt-1 divide-y divide-border-subtle">
              {[
                { label: 'View all clients', path: '/clients' },
                { label: 'Manage projects', path: '/projects' },
                { label: 'Create an invoice', path: '/invoices' },
                { label: 'Record payment', path: '/payments' },
              ].map(({ label, path }) => (
                <button
                  key={path}
                  type="button"
                  onClick={() => onNavigate(path)}
                  className="group flex w-full min-h-10 items-center gap-2 py-2.5 text-left cursor-pointer"
                >
                  <span className="flex-1 text-[13px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                    {label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/45 transition group-hover:text-primary group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
  );
}
