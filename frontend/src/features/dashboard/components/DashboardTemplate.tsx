import React, { useState, useMemo, useId } from 'react';
import { LoadErrorCard, DashboardSkeleton } from '@/shared/ui/Feedback';
import { formatCurrency } from '@/shared/utils/currency';
import { useDashboard } from '@/features/dashboard';
import { useWorkspaceSettings } from '@/features/settings';
import {
  WeeklyFeedbackPrompt,
  useFeedback,
  getWeeklyFeedbackCheckInState,
  readDismissedFeedbackWeeks,
  dismissFeedbackWeek,
} from '@/features/feedback';
import { useNavigate } from 'react-router-dom';
import {
  DashboardHeader,
  UpiBanner,
  OnboardingChecklist,
  KpiGrid,
  ReceivablesAging,
  RevenueChartPanel,
  AttentionActivity,
} from './DashboardSections';

interface DashboardTemplateProps {
  workspaceId: string;
  profileId: string;
  accountCreatedAt?: string | undefined;
}

const DashboardWeeklyFeedbackGate: React.FC<{
  workspaceId: string;
  profileId: string;
  accountCreatedAt: string;
  onOpenFullPage: () => void;
}> = ({ workspaceId, profileId, accountCreatedAt, onOpenFullPage }) => {
  const { feedbackList, isLoading, submitFeedback, isSubmitting } = useFeedback(workspaceId, profileId);
  const [dismissedWeeks, setDismissedWeeks] = useState(() => readDismissedFeedbackWeeks(profileId));

  if (isLoading) return null;

  const checkIn = getWeeklyFeedbackCheckInState({
    accountCreatedAt,
    submissions: feedbackList,
    dismissedWeeks,
  });

  if (!checkIn.shouldPrompt || !checkIn.currentWeek) {
    return null;
  }

  const week = checkIn.currentWeek;

  return (
    <WeeklyFeedbackPrompt
      week={week}
      isSubmitting={isSubmitting}
      onOpenFullPage={onOpenFullPage}
      onDismissForWeek={() => {
        setDismissedWeeks(dismissFeedbackWeek(profileId, week));
      }}
      onSubmitQuickFeedback={async ({ rating, message }) => {
        await submitFeedback({
          rating,
          category: 'other',
          message,
          prompt_week: week,
          page_context: '/dashboard',
        });
      }}
    />
  );
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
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

export const DashboardTemplate: React.FC<DashboardTemplateProps> = ({ workspaceId, profileId, accountCreatedAt }) => {
  const { metrics, isLoading, isPending, isError, error, refetch } = useDashboard(workspaceId, profileId);
  const { settings, isLoading: settingsLoading } = useWorkspaceSettings(workspaceId, profileId);
  const navigate = useNavigate();
  const chartGradId = useId();
  const [chartRange, setChartRange] = useState<'month' | 'week'>('month');
  const [chartView, setChartView] = useState<'chart' | 'table'>('chart');
  const [hoveredChartIdx, setHoveredChartIdx] = useState<number | null>(null);
  const [dismissOnboarding, setDismissOnboarding] = useState(() => {
    try {
      // Per-profile key: a shared browser must not hide one account's
      // onboarding because another account dismissed it. Legacy global
      // key still honoured for backwards compatibility.
      return localStorage.getItem(`ujrat.onboardingDismissed.${profileId}`) === '1'
        || localStorage.getItem('ujrat.onboardingDismissed') === '1';
    } catch {
      return false;
    }
  });

  const handleDismissOnboarding = () => {
    setDismissOnboarding(true);
    try {
      localStorage.setItem(`ujrat.onboardingDismissed.${profileId}`, '1');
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

  const firstName = metrics.profileName?.trim().split(/\s+/)[0] || 'there';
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
      done: metrics.outstanding > 0 || metrics.earnedThisMonth > 0,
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
  const sparklinePath =
    chartPoints.length > 1
      ? buildSmoothLinePath(
          chartPoints.map((_pt, ci) => ({
            x: (ci / Math.max(1, chartPoints.length - 1)) * 62 + 1,
            y: 19 - (chart.maxVal > 0 ? ((chart.values[ci] ?? 0) / chart.maxVal) * 16 : 0),
          }))
        )
      : null;
  const headerSubtitle = hasActions
    ? `${totalPipelineItems} item${totalPipelineItems !== 1 ? 's' : ''} require${totalPipelineItems !== 1 ? '' : 's'} action across your active pipeline`
    : 'All milestones and invoices are clear today';
  const openBanking = () => void navigate('/settings/banking');
  const go = (path: string) => void navigate(path);

  const outstandingTotalBase = metrics.outstanding + metrics.earnedThisMonth;
  const outstandingRatio =
    outstandingTotalBase > 0 ? Math.min(100, Math.round((metrics.outstanding / outstandingTotalBase) * 100)) : 0;

  return (
    <div className="space-y-6 animate-slide-up max-w-6xl">
      <DashboardHeader
        dateLabel={todayFormatted}
        greeting={getGreeting()}
        firstName={firstName}
        subtitle={headerSubtitle}
        upiId={settings?.upi_id}
        onOpenBanking={openBanking}
      />

      {!settingsLoading && !settings?.upi_id && <UpiBanner onOpenBannerBanking={openBanking} />}

      {showOnboarding && (
        <OnboardingChecklist steps={setupSteps} onDismiss={handleDismissOnboarding} onNavigate={go} />
      )}

      {accountCreatedAt && (
        <DashboardWeeklyFeedbackGate
          workspaceId={workspaceId}
          profileId={profileId}
          accountCreatedAt={accountCreatedAt}
          onOpenFullPage={() => go('/feedback')}
        />
      )}

      <KpiGrid kpis={kpis} sparklinePath={sparklinePath} outstandingRatio={outstandingRatio} onNavigate={go} />

      <ReceivablesAging buckets={aging} total={agingTotal} onOpenInvoices={() => void navigate('/invoices')} />

      <RevenueChartPanel
        range={chartRange}
        view={chartView}
        onRangeChange={setChartRange}
        onViewChange={setChartView}
        chartGradId={chartGradId}
        maxVal={chart.maxVal}
        points={chartPoints}
        linePath={linePath}
        areaPath={areaPath}
        activePoint={activePoint}
        hoveredIdx={hoveredChartIdx}
        onHover={setHoveredChartIdx}
        rows={chart.labels.map((label, i) => ({ label, value: chart.values[i] ?? 0 }))}
        total={chart.total}
      />

      <AttentionActivity actions={actionItems} total={totalPipelineItems} activities={metrics.activities} onNavigate={go} />
    </div>
  );
};
