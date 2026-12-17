import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

// Audit 4 regressions. The SQL/source asserts mirror security-hardening:
// the live behaviour lives in migrations and edge functions, so the tests
// pin the statements that carry each fix.
const ROOT = process.cwd();
const repoPath = (...parts: string[]) => {
  const fromRoot = path.join(ROOT, ...parts);
  if (existsSync(fromRoot)) return fromRoot;
  return path.join(ROOT, '../', ...parts);
};
const read = (...parts: string[]) => readFileSync(repoPath(...parts), 'utf8');

const PORTAL_TRUTH_SQL = read('backend/supabase/migrations/20261206000003_audit4_portal_truth.sql');
const SETTLEMENT_SQL = read('backend/supabase/migrations/20261206000004_audit4_settlement_guards.sql');
const METRICS_SQL = read('backend/supabase/migrations/20261206000005_audit4_dashboard_metrics.sql');
const SIGNING_SQL = read('backend/supabase/migrations/20261206000006_audit4_signing_idempotency.sql');

describe('Audit 4 Wave 1 — portal truth', () => {
  it('projects proposal pricing/timeline/terms into the portal bundle', () => {
    expect(PORTAL_TRUTH_SQL).toContain('prop.pricing, prop.timeline, prop.terms');
  });

  it('hides draft proposals and draft/void contracts from portal reads', () => {
    expect(PORTAL_TRUTH_SQL).toContain("AND prop.status <> 'draft'");
    expect(PORTAL_TRUTH_SQL).toContain("AND contr.status IN ('sent', 'signed')");
  });

  it('writes revision feedback to the proposal and fails loudly without one', () => {
    expect(PORTAL_TRUTH_SQL).toContain("UPDATE public.proposals");
    expect(PORTAL_TRUTH_SQL).toContain("status = 'revision_requested'");
    expect(PORTAL_TRUTH_SQL).toContain("RAISE EXCEPTION 'No sent proposal awaiting feedback'");
    expect(PORTAL_TRUTH_SQL).not.toContain('UPDATE public.project_briefs');
  });
});

describe('Audit 4 Wave 2 — settlement choke points', () => {
  it('refuses to reconcile draft invoices', () => {
    expect(SETTLEMENT_SQL).toContain("IF v_invoice.status = 'draft' THEN");
    expect(SETTLEMENT_SQL).toContain("RAISE EXCEPTION 'Draft invoices cannot be reconciled'");
  });

  it('guards proposal approval to the proposal-stage project', () => {
    expect(SETTLEMENT_SQL).toContain("AND status = 'proposal'");
    expect(SETTLEMENT_SQL).toContain("RAISE EXCEPTION 'Project is not awaiting proposal approval'");
  });

  it('rate-limits signed-url by IP before token verification and prefixes deliverable paths', () => {
    const src = read('backend/supabase/functions/create-signed-url/index.ts');
    expect(src.indexOf("principal: clientIp")).toBeLessThan(src.indexOf("supabase.rpc('get_portal_bundle'"));
    expect(src).toContain('safePath.startsWith(requiredPrefix)');
    // The invoices-bucket PDF branch was removed (2026-12-12 deep scan):
    // pdf_url was always null and nothing uploaded invoice PDFs.
    expect(src).not.toContain('pdf_url');
    expect(src).not.toContain("'invoices'");
  });

  it('rejects ambiguous bare-decimal webhook amounts instead of guessing the unit', () => {
    // Behavioral coverage lives in webhook-amount.test.ts; here we only pin
    // that the handler delegates to the shared normalizer and keeps the
    // invoice-currency guard.
    const src = read('backend/supabase/functions/payment-webhook/index.ts');
    expect(src).toContain('normalizeWebhookAmountPaise');
    expect(src).toContain("String(invoiceRow.currency || 'INR').toUpperCase() !== 'INR'");
  });
});

describe('Audit 4 Wave 3 — dashboard/metrics truth', () => {
  it('computes counts in SQL, INR-only money, and IST trailing buckets', () => {
    expect(METRICS_SQL).toContain("'active_projects', v_active_projects");
    expect(METRICS_SQL).toContain("'unpaid_invoice_count', v_unpaid_invoice_count");
    expect(METRICS_SQL).toContain("'daily_revenue', v_daily_revenue");
    expect(METRICS_SQL).toContain("AT TIME ZONE 'Asia/Kolkata'");
    expect(METRICS_SQL).toContain("AND i.currency = 'INR'");
    expect(METRICS_SQL).toContain("inv.currency = 'INR'");
  });

  it('no longer sends the dead p_profile_id to get_dashboard_data', () => {
    const src = read('frontend/src/features/dashboard/services/DashboardService.ts');
    expect(src).not.toContain("p_profile_id: profileId || ''");
  });

  it('does not fabricate the week chart from monthly totals', () => {
    const src = read('frontend/src/features/dashboard/components/DashboardTemplate.tsx');
    expect(src).not.toContain('/ 30');
    expect(src).toContain('metrics?.dailyRevenue');
  });
});

describe('Audit 4 Wave 4 — auth/workspace', () => {
  it('supplies the NOT NULL slug on workspace creation', () => {
    const src = read('frontend/src/features/workspace/services/WorkspaceService.ts');
    expect(src).toContain('insert({ profile_id: profileId, name, slug })');
  });

  it('sends password recovery straight to /reset and handles the event', () => {
    const auth = read('frontend/src/features/auth/services/AuthService.ts');
    expect(auth).toContain("redirectTo: `${window.location.origin}/reset`");
    const hook = read('frontend/src/features/auth/hooks/useAuth.ts');
    expect(hook).toContain("event === 'PASSWORD_RECOVERY'");
    expect(hook).not.toContain("hashParams.get('type')");
  });
});

describe('Audit 4 Wave 5 — exports and locks', () => {
  it('neutralises spreadsheet formula cells in CSV export', () => {
    const src = read('frontend/src/shared/utils/csvExport.ts');
    expect(src).toContain("/^\\s*[=+\\-@\\t\\r]/");
  });

  it('gates the printable UPI QR to payable statuses', () => {
    const src = read('frontend/src/features/invoices/components/InvoicePrintView.tsx');
    expect(src).toContain("'sent', 'viewed', 'partially_paid', 'overdue'");
    expect(src).not.toContain("'sent', 'viewed', 'pending_verification', 'partially_paid', 'overdue'");
  });

  it('locks proposal re-sends and cross-project proposal/contract saves', () => {
    const proposal = read('frontend/src/features/proposals/services/ProposalService.ts');
    expect(proposal).toContain('Proposal is locked once the project moves past the proposal stage');
    expect(proposal).toContain('Proposal does not belong to this project');
    const contract = read('frontend/src/features/contracts/services/ContractService.ts');
    expect(contract).toContain('Contract does not belong to this project');
  });

  it('locks deliverables for archived/completed projects in the service', () => {
    const src = read('frontend/src/features/deliverables/services/DeliverableService.ts');
    expect(src).toContain("project.status === 'archived'");
    expect(src.match(/Deliverables are locked/g)?.length).toBe(2);
  });

  it('includes invoice_items and contracts in the workspace backup', () => {
    // Backup table list is single-sourced in the repository (2026-12-12);
    // the template only streams BACKUP_TABLES in order via BlobParts.
    const src = read('frontend/src/features/settings/repositories/SettingsRepository.ts');
    expect(src).toContain("key: 'invoice_items'");
    expect(src).toContain("key: 'contracts'");
    const tpl = read('frontend/src/features/settings/components/SettingsTemplate.tsx');
    expect(tpl).toContain('BACKUP_TABLES');
    expect(tpl).toContain('exportWorkspaceJsonParts');
  });

  it('only logs/emails when portal signing actually inserts', () => {
    expect(SIGNING_SQL).toContain('RETURNING id INTO v_inserted_id');
    expect(SIGNING_SQL).toContain('IF v_inserted_id IS NOT NULL THEN');
  });
});

describe('Inherited audit — scale, dead paths, lean', () => {
  const SCALE_SQL = read('backend/supabase/migrations/20261206000007_inherited_scale_and_dead_email.sql');

  it('throttles portal view rows to one per hour', () => {
    expect(SCALE_SQL).toContain("AND created_at > now() - interval '1 hour'");
  });

  it('no longer queues email_logs from portal signing', () => {
    expect(SCALE_SQL).not.toContain('INSERT INTO public.email_logs');
  });

  it('batches retention deletes and prunes payment_audit_logs/file_uploads', () => {
    expect(SCALE_SQL).toContain('LIMIT 5000');
    expect(SCALE_SQL).toContain('DELETE FROM public.payment_audit_logs');
    expect(SCALE_SQL).toContain('DELETE FROM public.file_uploads');
    expect(SCALE_SQL).toContain('idx_payment_audit_logs_created_at');
  });

  it('does not pre-check deliverable membership on the client before signed URLs', () => {
    const src = read('frontend/src/features/portal/services/PortalService.ts');
    expect(src).not.toContain('PortalRepository.getDeliverables');
    expect(src).not.toContain('PortalRepository.getProject(');
  });

  it('fetches remaining pages in parallel and slims the guard fetch', () => {
    const repo = read('frontend/src/shared/utils/repository.ts');
    expect(repo).toContain('Promise.all(');
    const projects = read('frontend/src/features/projects/repositories/ProjectRepository.ts');
    expect(projects).toContain("select('id,name,status,client_id')");
  });
});
