import { supabase } from '@/shared/lib/supabaseClient';
import type { ActivityLog } from '@/shared/types';

export interface DashboardAging {
  overdue: number;
  due_7d: number;
  later: number;
}

export interface DashboardMetrics {
  profileName: string;
  activeProjects: number;
  outstanding: number;
  earnedThisMonth: number;
  totalClients: number;
  pipeline: { label: string; count: number; variant: 'outline' | 'primary' | 'success' | 'warning' }[];
  unpaidInvoiceCount: number;
  activities: ActivityLog[];
  monthlyRevenue: number[];
  monthLabels: string[];
  dailyRevenue: number[];
  aging: DashboardAging;
}

export class DashboardService {
  static getEmptyMetrics(profileName: string = 'Freelancer'): DashboardMetrics {
    return {
      profileName,
      activeProjects: 0,
      outstanding: 0,
      earnedThisMonth: 0,
      totalClients: 0,
      pipeline: [],
      unpaidInvoiceCount: 0,
      activities: [],
      monthlyRevenue: new Array(12).fill(0),
      monthLabels: [],
      dailyRevenue: new Array(7).fill(0),
      aging: { overdue: 0, due_7d: 0, later: 0 },
    };
  }

  static async getDashboardData(workspaceId: string, _profileId: string): Promise<DashboardMetrics> {
    if (!workspaceId) return this.getEmptyMetrics('Freelancer');

    const { data: rpcData, error: rpcError } = await supabase.rpc('get_dashboard_data', {
      p_workspace_id: workspaceId,
    });
    if (rpcError) throw rpcError;
    if (!rpcData) throw new Error('Dashboard RPC returned no data');

    const raw = rpcData as {
      profile?: { name?: string };
      profile_name?: string;
      metrics?: {
        total_clients?: number;
        active_projects?: number;
        pipeline?: Record<string, unknown>;
        unpaid_invoice_count?: number;
        outstanding?: number;
        earned_this_month?: number;
        monthly_revenue?: unknown[];
        month_labels?: unknown[];
        daily_revenue?: unknown[];
        aging?: { overdue?: number; due_7d?: number; later?: number };
      };
      aging?: { overdue?: number; due_7d?: number; later?: number };
      total_clients?: number;
      recent_projects?: { status: string }[];
      projects?: { status: string }[];
      recent_invoices?: { total: number | null; outstanding_balance?: number | null; status: string; created_at: string }[];
      invoices?: { total: number | null; outstanding_balance?: number | null; status: string; created_at: string }[];
      recent_activities?: ActivityLog[];
      activities?: ActivityLog[];
    };

    const profileName = raw.profile?.name || raw.profile_name || 'Freelancer';
    const totalClients = raw.metrics?.total_clients ?? raw.total_clients ?? 0;
    const activities = raw.recent_activities || raw.activities || [];

    const agingRaw = raw.metrics?.aging ?? raw.aging ?? { overdue: 0, due_7d: 0, later: 0 };
    const aging: DashboardAging = {
      overdue: Number(agingRaw.overdue) || 0,
      due_7d: Number(agingRaw.due_7d) || 0,
      later: Number(agingRaw.later) || 0,
    };

    // SQL metrics are authoritative; start from zeros and override below.
    const result: DashboardMetrics = {
      ...this.getEmptyMetrics(profileName),
      totalClients,
      activities,
      aging,
    };
    if (raw.metrics) {
      if (raw.metrics.outstanding !== undefined) result.outstanding = Number(raw.metrics.outstanding) || 0;
      if (raw.metrics.earned_this_month !== undefined) result.earnedThisMonth = Number(raw.metrics.earned_this_month) || 0;
      if (Array.isArray(raw.metrics.monthly_revenue)) {
        result.monthlyRevenue = raw.metrics.monthly_revenue.map((v: unknown) => Number(v) || 0);
      }
      if (Array.isArray(raw.metrics.month_labels)) {
        result.monthLabels = raw.metrics.month_labels.map((v: unknown) => String(v));
      }
      if (Array.isArray(raw.metrics.daily_revenue)) {
        result.dailyRevenue = raw.metrics.daily_revenue.map((v: unknown) => Number(v) || 0);
      }
      // Counts computed over all rows in SQL — the recent-10 sample the
      // client-side fallback counts from is wrong above 10 projects.
      if (raw.metrics.active_projects !== undefined) {
        result.activeProjects = Number(raw.metrics.active_projects) || 0;
      }
      if (raw.metrics.unpaid_invoice_count !== undefined) {
        result.unpaidInvoiceCount = Number(raw.metrics.unpaid_invoice_count) || 0;
      }
      if (raw.metrics.pipeline && typeof raw.metrics.pipeline === 'object') {
        const variants: Record<string, 'outline' | 'primary' | 'success' | 'warning'> = {
          'Proposal Sent': 'outline',
          'Contract Sent': 'primary',
          'In Progress': 'success',
          'Invoice Shared': 'warning',
        };
        result.pipeline = Object.entries(raw.metrics.pipeline as Record<string, unknown>).map(([label, count]) => ({
          label,
          count: Number(count) || 0,
          variant: variants[label] || 'outline',
        }));
      }
    }
    return result;
  }
}
