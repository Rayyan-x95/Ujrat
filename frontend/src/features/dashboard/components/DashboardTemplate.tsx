import React, { useState, useMemo } from 'react';
import { LoadErrorCard, DashboardSkeleton } from '@/shared/ui/Feedback';
import { formatCurrency } from '@/shared/utils/currency';
import { useDashboard } from '@/features/dashboard';
import { useWorkspaceSettings } from '@/features/settings';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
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

export const DashboardTemplate: React.FC<DashboardTemplateProps> = ({ workspaceId, profileId }) => {
  const { metrics, isLoading, isPending, isError, error, refetch } = useDashboard(workspaceId, profileId);
  const { settings, isLoading: settingsLoading } = useWorkspaceSettings(workspaceId, profileId);
  const navigate = useNavigate();
  const [chartRange, setChartRange] = useState<'month' | 'week'>('month');
  const [hoveredChartIdx, setHoveredChartIdx] = useState<number | null>(null);
  const [dismissOnboarding, setDismissOnboarding] = useState(() => {
    try { return localStorage.getItem('ujrat.onboardingDismissed') === '1'; } catch { return false; }
  });
  const handleDismissOnboarding = () => {
    setDismissOnboarding(true);
    try { localStorage.setItem('ujrat.onboardingDismissed', '1'); } catch {}
  };
  const todayFormatted = useMemo(() => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), []);

  const actionItems = useMemo(
    () => (metrics?.pipeline || []).filter(p => p.count > 0),
    [metrics?.pipeline]
  );

  // ─── Chart data (trailing IST buckets from the RPC) ─────────────────────────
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
    return { labels, values, maxVal };
  }, [metrics?.monthlyRevenue, metrics?.monthLabels, metrics?.dailyRevenue, chartRange]);

  // ─── Revenue comparison ─────────────────────────────────────────────────────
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
        diffLabel: `${formatCurrency(Math.abs(diff))} ${diff >= 0 ? 'more' : 'less'} than last month`,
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
  const outstandingProposalsCount = metrics.pipeline.find(p => p.label === 'Proposal Sent')?.count || 0;
  const unpaidInvoicesCount = metrics.unpaidInvoiceCount ?? (metrics.pipeline.find(p => p.label === 'Invoice Shared')?.count || 0);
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
        ? revenueComparison.isPositive ? 'text-success' : 'text-destructive'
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
      sub: 'In your workspace',
      path: '/clients',
    },
  ];

  const aging = [
    { label: 'Overdue', value: metrics.aging.overdue, urgent: metrics.aging.overdue > 0 },
    { label: 'Due in 7 days', value: metrics.aging.due_7d, urgent: false },
    { label: 'Later', value: metrics.aging.later, urgent: false },
  ];

  return (
    <div className="space-y-8 animate-slide-up max-w-5xl">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="space-y-1">
        <p className="text-[11px] font-medium text-muted-foreground select-none m-0 tabular-nums">
          {todayFormatted}
        </p>
        <h1 className="text-xl font-semibold text-foreground tracking-tight m-0">
          {getGreeting()}, {firstName}
        </h1>
        <p className="text-[13px] text-muted-foreground m-0">
          {hasActions
            ? `${totalPipelineItems} item${totalPipelineItems !== 1 ? 's' : ''} need${totalPipelineItems !== 1 ? '' : 's'} your attention.`
            : 'All clear — nothing needs your attention today.'}
        </p>
      </header>

      {/* ── UPI readiness ──────────────────────────────────────────────────── */}
      {!settingsLoading && !settings?.upi_id && (
        <button
          onClick={() => navigate('/settings')}
          className="w-full flex items-center gap-2 border-l-2 border-warning pl-3 py-1 text-left cursor-pointer group"
        >
          <span className="text-[12px] font-medium text-foreground">Add UPI ID to enable QR payments</span>
          <ArrowRight className="h-3.5 w-3.5 ml-auto text-muted-foreground shrink-0 transition-transform group-hover:translate-x-0.5" />
        </button>
      )}

      {/* ── Onboarding ─────────────────────────────────────────────────────── */}
      {showOnboarding && (
        <section className="border-t border-border pt-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground tracking-tight m-0">Welcome to Ujrat — set up in 3 steps</h2>
              <p className="text-[12px] text-muted-foreground m-0 mt-0.5">
                Clients, agreements with a documented acceptance trail, and zero-fee UPI payments.
              </p>
            </div>
            <button
              onClick={handleDismissOnboarding}
              className="text-muted-foreground hover:text-foreground p-1 cursor-pointer shrink-0"
              title="Dismiss guide"
              aria-label="Dismiss guide"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 divide-y divide-border-subtle border-y border-border-subtle">
            {setupSteps.map((step, i) => (
              <button
                key={step.title}
                onClick={() => navigate(step.path)}
                className="group flex w-full items-center gap-3 py-3 text-left cursor-pointer"
              >
                {step.done ? (
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                ) : (
                  <span className="w-4 text-center text-[12px] font-mono text-muted-foreground shrink-0">{i + 1}</span>
                )}
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-medium text-foreground">{step.title}</span>
                  <span className="block text-[11px] text-muted-foreground">{step.description}</span>
                </span>
                <span className="flex items-center gap-1 text-[12px] font-medium text-muted-foreground group-hover:text-primary shrink-0">
                  {step.cta}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ── Key numbers ────────────────────────────────────────────────────── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-border divide-x divide-border-subtle">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            onClick={() => navigate(kpi.path)}
            className="group px-5 py-4 text-left cursor-pointer hover:bg-surface/50 transition-colors"
          >
            <span className="block text-[11px] font-medium text-muted-foreground">{kpi.label}</span>
            <span className="block mt-1 text-[22px] leading-none font-semibold text-foreground tracking-tight tabular-nums">
              {kpi.value}
            </span>
            <span className={`block mt-1.5 text-[11px] leading-snug ${kpi.subClassName ?? 'text-muted-foreground'}`}>
              {kpi.sub}
            </span>
          </button>
        ))}
      </section>

      {/* ── Aging ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-x-10 gap-y-2" data-testid="aging-buckets">
        {aging.map((bucket) => (
          <button
            key={bucket.label}
            onClick={() => navigate('/invoices')}
            className="group flex items-baseline gap-2 cursor-pointer"
          >
            <span className="text-[12px] text-muted-foreground group-hover:text-foreground">{bucket.label}</span>
            <span className={`text-[13px] font-semibold tabular-nums ${bucket.urgent ? 'text-destructive' : 'text-foreground'}`}>
              {formatCurrency(bucket.value)}
            </span>
          </button>
        ))}
      </div>

      {/* ── Revenue chart ──────────────────────────────────────────────────── */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-[12px] font-semibold text-muted-foreground tracking-tight m-0">Monthly Revenue</h2>
          <div className="flex items-center gap-4 shrink-0">
            {(['week', 'month'] as const).map(r => (
              <button
                key={r}
                onClick={() => setChartRange(r)}
                className={`text-[12px] font-medium pb-0.5 cursor-pointer transition-colors ${
                  chartRange === r
                    ? 'text-foreground border-b-2 border-primary'
                    : 'text-muted-foreground hover:text-foreground border-b-2 border-transparent'
                }`}
              >
                {r === 'week' ? 'Week' : '8 months'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex h-44 items-end gap-2 sm:gap-3 px-1" role="img" aria-label={`Revenue chart, ${chartRange === 'month' ? 'last 8 months' : 'last 7 days'}`}>
          {chart.values.map((val, idx) => {
            const isHov = hoveredChartIdx === idx;
            const heightPct = Math.max(2, (val / chart.maxVal) * 100);
            return (
              <div
                key={idx}
                className="group flex flex-1 flex-col items-center justify-end h-full min-w-0 cursor-default"
                onMouseEnter={() => setHoveredChartIdx(idx)}
                onMouseLeave={() => setHoveredChartIdx(null)}
                title={`${chart.labels[idx] || ''}: ${formatCurrency(val)}`}
              >
                <span className={`mb-1.5 text-[10px] font-mono tabular-nums whitespace-nowrap transition-opacity ${isHov ? 'text-foreground opacity-100' : 'opacity-0'}`}>
                  {formatCurrency(val)}
                </span>
                <div
                  className={`w-full max-w-10 rounded-sm transition-colors ${isHov ? 'bg-primary' : 'bg-primary/30'}`}
                  style={{ height: `${heightPct}%` }}
                />
                <span className={`mt-2 text-[10px] font-mono ${isHov ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {chart.labels[idx] || ''}
                </span>
              </div>
            );
          })}
        </div>
        {chartRange === 'week' && (
          <p className="mt-2 text-[11px] text-muted-foreground m-0">
            Daily collections for the last 7 days.
          </p>
        )}
      </section>

      {/* ── Attention + Activity ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 border-t border-border pt-6">
        <section className="lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[12px] font-semibold text-muted-foreground tracking-tight m-0">Needs Attention</h2>
            {hasActions && (
              <span className="text-[12px] font-semibold text-primary tabular-nums">{totalPipelineItems}</span>
            )}
          </div>

          {hasActions ? (
            <div className="mt-2 divide-y divide-border-subtle">
              {actionItems.map(item => {
                const meta = ACTION_LABELS[item.label] ?? {
                  title: item.label,
                  description: 'Pipeline items',
                  path: '/projects',
                };
                return (
                  <button
                    key={item.label}
                    onClick={() => navigate(meta.path)}
                    className="group flex w-full items-baseline gap-3 py-3 text-left cursor-pointer"
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] font-medium text-foreground group-hover:text-primary">
                        {meta.title}
                      </span>
                      <span className="block text-[11px] text-muted-foreground mt-0.5">{meta.description}</span>
                    </span>
                    <span className="text-[11px] text-muted-foreground">{item.label}</span>
                    <span className="text-base font-semibold tabular-nums text-foreground w-8 text-right">
                      {item.count}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/50 opacity-0 group-hover:opacity-100 transition shrink-0 self-center" />
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-[13px] text-muted-foreground m-0">
              <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
              All milestones clear — proposals, contracts, deliverables, and invoices are up to date.
            </p>
          )}
        </section>

        <div className="space-y-8">
          <section>
            <h2 className="text-[12px] font-semibold text-muted-foreground tracking-tight m-0">Activity Feed</h2>
            {metrics.activities.length === 0 ? (
              <p className="mt-3 text-[12px] text-muted-foreground leading-relaxed m-0">
                No recent activity. Activity will appear here as proposals, projects, and invoices are updated.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-border-subtle max-h-75 overflow-y-auto">
                {metrics.activities.map((a) => (
                  <div key={a.id} className="flex items-baseline gap-3 py-2.5">
                    <span className="flex-1 min-w-0 text-[12px] text-foreground leading-snug">{a.action}</span>
                    <span className="shrink-0 text-[10px] font-mono tabular-nums text-muted-foreground">
                      {new Date(a.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-[12px] font-semibold text-muted-foreground tracking-tight m-0">Quick Actions</h2>
            <div className="mt-2 divide-y divide-border-subtle">
              {[
                { label: 'View all clients', path: '/clients' },
                { label: 'Manage projects', path: '/projects' },
                { label: 'Create an invoice', path: '/invoices' },
                { label: 'Record payment', path: '/payments' },
              ].map(({ label, path }) => (
                <button
                  key={path}
                  onClick={() => navigate(path)}
                  className="group flex w-full items-center gap-2 py-2.5 text-left cursor-pointer"
                >
                  <span className="flex-1 text-[12px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                    {label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 transition group-hover:text-primary group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
