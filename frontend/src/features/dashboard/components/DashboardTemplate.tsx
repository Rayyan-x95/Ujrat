import React, { useState, useMemo, useId } from 'react';
import { LoadErrorCard, DashboardSkeleton } from '@/shared/ui/Feedback';
import { formatCurrency } from '@/shared/utils/currency';
import { useDashboard } from '@/features/dashboard';
import { useWorkspaceSettings } from '@/features/settings';
import {
  ArrowRight,
  CheckCircle2,
  X,
  AlertCircle,
  BarChart3,
  Table as TableIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DashboardTemplateProps {
  workspaceId: string;
  profileId: string;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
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

function buildSmoothLinePath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  const first = pts[0]!;
  if (pts.length === 1) return `M ${first.x} ${first.y}`;
  let d = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]!;
    const p1 = pts[i + 1]!;
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(2)} ${p0.y.toFixed(2)}, ${cx.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

export const DashboardTemplate: React.FC<DashboardTemplateProps> = ({ workspaceId, profileId }) => {
  const { metrics, isLoading, isPending, isError, error, refetch } = useDashboard(workspaceId, profileId);
  const { settings, isLoading: settingsLoading } = useWorkspaceSettings(workspaceId, profileId);
  const navigate = useNavigate();
  const chartGradId = useId();
  const [chartRange, setChartRange] = useState<'month' | 'week'>('month');
  const [chartView, setChartView] = useState<'chart' | 'table'>('chart');
  const [hoveredChartIdx, setHoveredChartIdx] = useState<number | null>(null);
  const [dismissOnboarding, setDismissOnboarding] = useState(() => {
    try {
      return localStorage.getItem('ujrat.onboardingDismissed') === '1';
    } catch {
      return false;
    }
  });

  const handleDismissOnboarding = () => {
    setDismissOnboarding(true);
    try {
      localStorage.setItem('ujrat.onboardingDismissed', '1');
    } catch {
      // ignore storage errors
    }
  };

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  const actionItems = useMemo(
    () => (metrics?.pipeline || []).filter((p) => p.count > 0),
    [metrics?.pipeline]
  );

  const chart = useMemo(() => {
    let labels: string[] = [];
    let values: number[] = [];
    if (chartRange === 'month') {
      const allLabels = metrics?.monthLabels || [];
      const allValues = metrics?.monthlyRevenue || [];
      labels = allLabels.slice(-8);
      values = allValues.slice(-8);
    } else {
      values = (metrics?.dailyRevenue || []).slice(-7);
      labels = values.map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (values.length - 1 - i));
        return d.toLocaleDateString('en-IN', { weekday: 'short' });
      });
    }
    const rawMax = values.length ? Math.max(...values) : 0;
    const maxVal = rawMax > 0 ? Math.max(Math.ceil(rawMax * 1.15), 1000) : 1000;
    const total = values.reduce((acc, v) => acc + v, 0);
    return { labels, values, maxVal, total };
  }, [metrics?.monthlyRevenue, metrics?.monthLabels, metrics?.dailyRevenue, chartRange]);

  const revenueComparison = useMemo(() => {
    const rev = metrics?.monthlyRevenue || [];
    const thisMonthRev = metrics?.earnedThisMonth || 0;
    const lastMonthRev = rev.length >= 2 ? rev[rev.length - 2] || 0 : 0;
    if (lastMonthRev > 0 && thisMonthRev === 0) {
      return { hasComparison: false, isPositive: true, pctLabel: '—', diffLabel: 'No revenue recorded this month' };
    }
    if (lastMonthRev > 0) {
      const diff = thisMonthRev - lastMonthRev;
      const pct = Math.round((diff / lastMonthRev) * 100);
      return {
        hasComparison: true,
        isPositive: diff >= 0,
        pctLabel: `${diff >= 0 ? '+' : ''}${pct}%`,
        diffLabel: `${formatCurrency(Math.abs(diff))} ${diff >= 0 ? 'more' : 'less'} vs last month`,
      };
    }
    if (thisMonthRev > 0) {
      return { hasComparison: true, isPositive: true, pctLabel: 'New', diffLabel: 'First revenue recorded this month' };
    }
    return { hasComparison: false, isPositive: true, pctLabel: '—', diffLabel: 'Direct UPI & bank settlements' };
  }, [metrics?.monthlyRevenue, metrics?.earnedThisMonth]);

  if (isLoading || isPending || !workspaceId || (!metrics && !isError)) {
    return <DashboardSkeleton />;
  }

  if (isError && !metrics) {
    return (
      <LoadErrorCard
        title="Failed to Load Dashboard"
        message={error instanceof Error ? error.message : 'An error occurred while fetching your dashboard metrics.'}
        onRetry={() => refetch()}
        className="my-8"
      />
    );
  }

  if (!metrics) {
    return <DashboardSkeleton />;
  }

  const firstName = metrics.profileName.split(' ')[0] || metrics.profileName;
  const hasActions = actionItems.length > 0;
  const outstandingProposalsCount = metrics.pipeline.find((p) => p.label === 'Proposal Sent')?.count || 0;
  const unpaidInvoicesCount =
    metrics.unpaidInvoiceCount ?? (metrics.pipeline.find((p) => p.label === 'Invoice Shared')?.count || 0);
  const totalPipelineItems = actionItems.reduce((s, i) => s + i.count, 0);
  const showOnboarding = !dismissOnboarding && !(metrics.totalClients > 0 && metrics.activeProjects > 0);

  const setupSteps = [
    {
      done: metrics.totalClients > 0,
      title: 'Add your first Client',
      description: 'Contact info, GSTIN, and billing address.',
      cta: 'Add client',
      path: '/clients?create=true',
    },
    {
      done: metrics.activeProjects > 0,
      title: 'Create a project',
      description: 'Deliverables, milestone dates, and agreements.',
      cta: 'New project',
      path: '/projects?create=true',
    },
    {
      done: metrics.outstanding > 0,
      title: 'Send a UPI invoice',
      description: 'Payments land directly in your bank — 0% fees.',
      cta: 'Create invoice',
      path: '/invoices',
    },
  ];

  const kpis = [
    {
      label: 'Outstanding',
      value: formatCurrency(metrics.outstanding),
      sub: `${unpaidInvoicesCount} invoice${unpaidInvoicesCount !== 1 ? 's' : ''} pending payment`,
      path: '/invoices',
    },
    {
      label: 'Earned this month',
      value: formatCurrency(metrics.earnedThisMonth),
      sub: revenueComparison.hasComparison
        ? `${revenueComparison.pctLabel} · ${revenueComparison.diffLabel}`
        : revenueComparison.diffLabel,
      subClassName: revenueComparison.hasComparison
        ? revenueComparison.isPositive
          ? 'text-success'
          : 'text-destructive'
        : undefined,
      path: '/payments',
    },
    {
      label: 'Active projects',
      value: String(metrics.activeProjects),
      sub: `${outstandingProposalsCount} proposal${outstandingProposalsCount !== 1 ? 's' : ''} awaiting response`,
      path: '/projects',
    },
    {
      label: 'Clients',
      value: String(metrics.totalClients),
      sub: 'Registered in workspace',
      path: '/clients',
    },
  ];

  const aging = [
    { label: 'Overdue', value: metrics.aging.overdue, urgent: metrics.aging.overdue > 0, barClass: 'bg-destructive' },
    { label: 'Due in 7 days', value: metrics.aging.due_7d, urgent: false, barClass: 'bg-warning' },
    { label: 'Later', value: metrics.aging.later, urgent: false, barClass: 'bg-primary' },
  ];
  const agingTotal = aging.reduce((acc, b) => acc + b.value, 0);

  // SVG chart coordinates (viewBox 640 x 190, full-width preserveAspectRatio="none")
  const SVG_W = 640;
  const SVG_H = 190;
  const PAD_Y = 16;
  const PLOT_H = SVG_H - PAD_Y * 2;

  const chartPoints = chart.values.map((v, i) => {
    const xPct =
      chart.values.length <= 1
        ? 50
        : (i / (chart.values.length - 1)) * 100;
    const x = (xPct / 100) * SVG_W;
    const ratio = chart.maxVal > 0 ? v / chart.maxVal : 0;
    const y = PAD_Y + (1 - ratio) * PLOT_H;
    const yPct = (y / SVG_H) * 100;
    return { x, y, xPct, yPct, value: v, label: chart.labels[i] ?? '' };
  });

  const linePath = buildSmoothLinePath(chartPoints);
  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${chartPoints[chartPoints.length - 1]!.x.toFixed(2)} ${(PAD_Y + PLOT_H).toFixed(2)} L ${chartPoints[0]!.x.toFixed(2)} ${(PAD_Y + PLOT_H).toFixed(2)} Z`
      : '';

  const activePoint =
    hoveredChartIdx !== null && chartPoints[hoveredChartIdx]
      ? chartPoints[hoveredChartIdx]
      : chartPoints[chartPoints.length - 1];

  return (
    <div className="space-y-6 animate-slide-up max-w-6xl">
      {/* ── SaaS Overview Header ───────────────────────────────────────────── */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1">
          <p className="text-[11.5px] font-medium text-muted-foreground select-none m-0">
            {todayFormatted}
          </p>
          <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-foreground tracking-[-0.03em] leading-tight m-0">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-[13.5px] text-muted-foreground m-0">
            {hasActions
              ? `${totalPipelineItems} item${totalPipelineItems !== 1 ? 's' : ''} require${totalPipelineItems !== 1 ? '' : 's'} action across your active pipeline`
              : 'All milestones and invoices are clear today'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {settings?.upi_id && (
            <button
              type="button"
              onClick={() => void navigate('/settings/banking')}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-[12px] text-foreground shadow-2xs hover:border-foreground/20 transition-colors cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
              <span className="font-mono text-foreground">{settings.upi_id}</span>
            </button>
          )}
        </div>
      </header>

      {/* ── UPI readiness banner ───────────────────────────────────────────── */}
      {!settingsLoading && !settings?.upi_id && (
        <button
          type="button"
          onClick={() => void navigate('/settings/banking')}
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
      )}

      {/* ── Onboarding Checklist ───────────────────────────────────────────── */}
      {showOnboarding && (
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
              onClick={handleDismissOnboarding}
              className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-surface-raised transition-colors cursor-pointer shrink-0"
              title="Dismiss guide"
              aria-label="Dismiss guide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="divide-y divide-border-subtle">
            {setupSteps.map((step, i) => (
              <button
                key={step.title}
                type="button"
                onClick={() => void navigate(step.path)}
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
      )}

      {/* ── Architectural 4-Card KPI Bento Grid (Crisp SaaS Numerals) ────────── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => void navigate(kpi.path)}
            className="group rounded-xl border border-border bg-card p-5 text-left cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-primary/30 hover:shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] transition-all min-w-0 flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-[12px] font-medium text-muted-foreground">{kpi.label}</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/45 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
            </div>

            <div className="flex items-end justify-between gap-2 w-full">
              <span className="tabular-amount text-[26px] leading-none font-semibold text-foreground tracking-[-0.03em]">
                {kpi.value}
              </span>
              {/* Subtle data sparkline for financial cards */}
              {idx === 1 && chartPoints.length > 1 && (
                <svg viewBox="0 0 64 22" className="h-5 w-14 text-success shrink-0" aria-hidden="true">
                  <path
                    d={buildSmoothLinePath(
                      chartPoints.map((_pt, ci) => ({
                        x: (ci / Math.max(1, chartPoints.length - 1)) * 62 + 1,
                        y: 19 - (chart.maxVal > 0 ? ((chart.values[ci] ?? 0) / chart.maxVal) * 16 : 0),
                      }))
                    )}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              )}
              {idx === 0 && (
                <span className="h-1.5 w-10 rounded-full bg-surface overflow-hidden flex shrink-0" aria-hidden="true">
                  <span
                    className="h-full bg-primary rounded-full"
                    style={{ width: metrics.outstanding > 0 ? '68%' : '0%' }}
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

      {/* ── Receivables Aging Strip ────────────────────────────────────────── */}
      <section className="rounded-xl border border-border bg-card px-5 py-3.5 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[12px] font-medium text-muted-foreground">Receivables aging breakdown</span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5" data-testid="aging-buckets">
            {aging.map((bucket) => (
              <button
                key={bucket.label}
                type="button"
                onClick={() => void navigate('/invoices')}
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
        {agingTotal > 0 && (
          <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden flex">
            {aging.map((b) =>
              b.value > 0 ? (
                <div
                  key={b.label}
                  className={`${b.barClass} h-full`}
                  style={{ width: `${Math.max(4, (b.value / agingTotal) * 100)}%` }}
                />
              ) : null
            )}
          </div>
        )}
      </section>

      {/* ── Collections Revenue Curve + Table Switcher ─────────────────────── */}
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-[15px] font-semibold text-foreground m-0">
              Revenue collections
            </h2>
            <p className="text-[12px] text-muted-foreground m-0">
              {chartRange === 'month' ? 'Trailing 8 months · Verified INR settlements' : 'Trailing 7 days · Daily settlement ledger'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Period read-out badge */}
            {activePoint && chartView === 'chart' && (
              <div className="hidden sm:flex items-center gap-2 rounded-lg border border-border-subtle bg-surface/65 px-2.5 py-1 text-[11.5px]">
                <span className="text-muted-foreground">{activePoint.label || 'Period'}:</span>
                <span className="tabular-amount font-semibold text-foreground">
                  {formatCurrency(activePoint.value)}
                </span>
              </div>
            )}

            {/* Chart / Table Toggle */}
            <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
              <button
                type="button"
                onClick={() => setChartView('chart')}
                aria-label="Chart view"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  chartView === 'chart'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Chart
              </button>
              <button
                type="button"
                onClick={() => setChartView('table')}
                aria-label="Table view"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  chartView === 'table'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" />
                Table
              </button>
            </div>

            {/* Range Switch */}
            <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
              <button
                type="button"
                onClick={() => setChartRange('month')}
                className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  chartRange === 'month'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setChartRange('week')}
                className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  chartRange === 'week'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                7 Days
              </button>
            </div>
          </div>
        </div>

        {chartView === 'chart' ? (
          <div className="space-y-2">
            <div className="relative flex gap-3 items-stretch">
              {/* Compact Y-Axis */}
              <div className="hidden sm:flex flex-col justify-between py-2 text-right font-mono text-[10.5px] text-muted-foreground w-12 shrink-0 select-none">
                <span>{formatCompactINR(chart.maxVal)}</span>
                <span>{formatCompactINR(chart.maxVal * 0.5)}</span>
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
                  {chartPoints.map((pt, idx) => {
                    const isActive = hoveredChartIdx === idx;
                    return (
                      <div
                        key={idx}
                        onMouseEnter={() => setHoveredChartIdx(idx)}
                        onMouseLeave={() => setHoveredChartIdx(null)}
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

                {/* X-Axis Labels aligned strictly via matching xPct */}
                <div className="relative h-6 pt-1.5 font-mono text-[10.5px] text-muted-foreground select-none">
                  {chartPoints.map((pt, idx) => (
                    <button
                      key={`${pt.label}-${idx}`}
                      type="button"
                      onMouseEnter={() => setHoveredChartIdx(idx)}
                      onFocus={() => setHoveredChartIdx(idx)}
                      onMouseLeave={() => setHoveredChartIdx(null)}
                      onBlur={() => setHoveredChartIdx(null)}
                      style={{ left: `${pt.xPct}%` }}
                      className={`absolute -translate-x-1/2 whitespace-nowrap px-1 rounded transition-colors cursor-pointer ${
                        hoveredChartIdx === idx ? 'text-foreground font-semibold' : ''
                      }`}
                    >
                      {pt.label}
                    </button>
                  ))}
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
                {chart.labels.map((lbl, idx) => {
                  const val = chart.values[idx] ?? 0;
                  const share = chart.total > 0 ? ((val / chart.total) * 100).toFixed(1) : '0.0';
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

      {/* ── Attention + Activity Split ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
            <h2 className="font-display text-[14.5px] font-semibold text-foreground m-0">
              Needs Attention
            </h2>
            {hasActions && (
              <span className="font-mono text-[11.5px] font-semibold text-primary bg-primary-subtle border border-primary/20 px-2 py-0.5 rounded-full">
                {totalPipelineItems}
              </span>
            )}
          </div>

          {hasActions ? (
            <div className="divide-y divide-border-subtle mt-1">
              {actionItems.map((item) => {
                const meta = ACTION_LABELS[item.label] ?? {
                  title: item.label,
                  description: 'Pipeline items',
                  path: '/projects',
                };
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => void navigate(meta.path)}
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
            {metrics.activities.length === 0 ? (
              <p className="mt-3 text-[12.5px] text-muted-foreground leading-relaxed m-0">
                No recent activity. Updates appear as proposals, contracts, and invoices change state.
              </p>
            ) : (
              <div className="mt-1 divide-y divide-border-subtle max-h-60 overflow-y-auto">
                {metrics.activities.map((a) => (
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
                  onClick={() => void navigate(path)}
                  className="group flex w-full items-center gap-2 py-2.5 text-left cursor-pointer"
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
    </div>
  );
};
