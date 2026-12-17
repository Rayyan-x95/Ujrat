import { test, expect, type Page } from '@playwright/test';
import { supabase, signInAsFreelancer, mintPortalToken } from './helpers';


async function clickTab(page: any, tabName: string, isPortal = false) {
  const selector = isPortal
    ? `button[role="tab"]:has-text("${tabName}")`
    : `nav[aria-label="Project workflow"] button:has-text("${tabName}")`;
  const tabButton = page.locator(selector);
  // Project pages render a skeleton while the workspace data loads.
  await expect(tabButton).toBeVisible({ timeout: 35000 });

  let isActive = false;
  for (let i = 0; i < 5; i++) {
    await tabButton.click();
    const className = await tabButton.getAttribute('class');
    const ariaSelected = isPortal ? await tabButton.getAttribute('aria-selected') : null;
    if (
      ariaSelected === 'true' ||
      (className && (className.includes('bg-primary-muted') || className.includes('bg-primary/10') || className.includes('text-primary')))
    ) {
      isActive = true;
      break;
    }
    await page.waitForTimeout(500);
  }
  expect(isActive).toBe(true);
}


test.describe('Client Portal Flow', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', err => console.log('BROWSER EXCEPTION:', err.message));

    // signInAsFreelancer ensures the shared test session on first use.
    await signInAsFreelancer(page);

    // Ensure the workspace_settings has a upi_id configured so the payment panel is rendered in client portal
    const { data: { user } } = await supabase.auth.getUser();
    const { data: workspaces } = await supabase
      .from('workspaces')
      .select('id')
      .eq('profile_id', user?.id ?? '')
      .is('deleted_at', null)
      .limit(1);

    if (workspaces && workspaces[0]) {
      const workspaceId = workspaces[0].id;
      await supabase
        .from('workspace_settings')
        .update({ upi_id: 'test-payout@upi' })
        .eq('workspace_id', workspaceId);
    }
  });

  test('should complete the entire portal lifecycle: approve proposal, sign contract, submit payment', async ({ page }) => {
    test.setTimeout(240000);
    // 1. Create client first
    const timestamp = Date.now();
    const portalClientEmail = `portal-client-${timestamp}@example.com`;
    const portalClientName = `Portal Client ${timestamp}`;
    await page.goto('/clients');
    await page.click('button:has-text("Add Client")');
    await page.fill('input[placeholder="Arjun Mehta"]', portalClientName);
    await page.fill('input[placeholder="arjun@company.in"]', portalClientEmail);
    await page.click('button:has-text("Register Client")');
    await page.waitForSelector(`text=${portalClientName}`);

    const projectName = `Portal E2E Project ${timestamp}`;

    // 2. Now create the project
    await page.goto('/projects');
    await page.click('button:has-text("New Project")');

    // Fill project form
    await page.getByLabel('Project Name', { exact: true }).fill(projectName);
    // Picker is search-first (50-row page): filter to the just-created client.
    await page.getByLabel('Search clients').fill(portalClientName);
    await page.waitForTimeout(700);
    await page.getByLabel('Target Client').selectOption({ label: portalClientName });
    await page.getByLabel('Project Value / Budget (INR)').fill('25000');
    await page.click('button:has-text("Create Project")');

    // Click the project row to navigate to details
    await page.locator(`text="${projectName}"`).first().click();

    // Should navigate to project details
    await expect(page.locator(`h1:has-text("${projectName}")`)).toBeVisible({ timeout: 35000 });
    await page.waitForURL('**/projects/*');
    const projectUrl = page.url();
    const projectId = projectUrl.split('/').pop() || '';

     // 3. Create and Send Proposal
    await clickTab(page, 'proposal');
    await page.getByLabel('Work included').fill('Portal E2E Scope Description');
    await page.getByLabel('Price (INR)').fill('25000');
    await page.getByLabel('Timeline').fill('2 weeks');
    await page.click('button:has-text("Share with Client")');
    await expect(page.locator('text="Proposal Sent to Client"')).toBeVisible({ timeout: 35000 });

    // 4. Mint a portal token (hashed at rest, so it cannot be read back)
    const portalToken = await mintPortalToken(projectId);
    expect(portalToken).toBeTruthy();
    const portalUrl = `/portal/${portalToken}`;

    // 5. Navigate to Client Portal
    await page.goto(portalUrl);
    await expect(page.locator(`text=${projectName}`)).toBeVisible({ timeout: 35000 });
    await clickTab(page, 'Proposal', true);
    await expect(page.locator('text=Approve Proposal')).toBeVisible({ timeout: 35000 });

    // 6. Client approves proposal
    await page.click('button:has-text("Approve Proposal")');
    await expect(page.locator('text=Proposal Approved')).toBeVisible({ timeout: 35000 });

    // 7. Freelancer sends Contract
    await page.goto(projectUrl);
    await clickTab(page, 'contract');
    await page.click('button:has-text("Send Contract to Client")');
    await expect(page.locator('text=Contract Shared with Client')).toBeVisible({ timeout: 35000 });

    // 8. Client signs Contract
    await page.goto(portalUrl);
    await clickTab(page, 'Contract', true);

    // SignaturePad gates on: typed name (>=2 chars) + legal-acknowledgement
    // checkbox + drawn-or-typed mode. Use typed mode so no canvas drawing
    // is required.
    await page.click('button:has-text("Type")');
    await page.fill('input[placeholder="e.g. Rahul Sharma"]', 'Arjun Mehta');
    await page.check('input[type="checkbox"]');
    await page.click('button:has-text("Sign & Authorize Contract")');
    await expect(page.locator('text=Agreement Signed')).toBeVisible({ timeout: 35000 });

    // 9. Freelancer generates Invoice
    await signInAsFreelancer(page);
    await page.goto(projectUrl);
    await clickTab(page, 'invoices');
    await page.click('button:has-text("Generate Invoice")');
    await page.click('button:has-text("Compute & Create splits")');
    await expect(page.locator('p:has-text("INV-")')).toBeVisible({ timeout: 35000 });

    // A draft is invisible to the client - issue it so the portal can pay it.
    await page.click('button:has-text("Issue to Client")');
    await expect(page.locator('text=Invoice Issued')).toBeVisible({ timeout: 35000 });

    const { data: issuedInvoice } = await supabase
      .from('invoices')
      .select('id, workspace_id, invoice_number')
      .eq('project_id', projectId)
      .is('deleted_at', null)
      .single();
    if (!issuedInvoice) throw new Error('issued invoice not found');

    // 10. Client submits payment reference (and an optional proof upload)
    await page.goto(portalUrl);
    // Opening the portal stamps issued invoices sent -> viewed.
    await expect.poll(async () => {
      const { data } = await supabase
        .from('invoices')
        .select('status')
        .eq('id', issuedInvoice.id)
        .single();
      return data?.status;
    }, { timeout: 35000 }).toBe('viewed');
    await clickTab(page, 'Invoices', true);
    await page.click('p:has-text("INV-")');
    // 1x1 transparent PNG: exercises the signed upload path, not image rendering.
    await page.getByLabel('Payment Proof (Optional)').setInputFiles({
      name: 'proof.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
    });
    const portalUtr = String(Math.floor(100000000000 + Math.random() * 900000000000));
    await page.fill('input[placeholder="e.g. 423156789012"]', portalUtr);
    await page.click('button:has-text("Submit UTR for Verification")');
    await expect(page.locator('text=Payment Submitted').first()).toBeVisible({ timeout: 35000 });

    // The proof is stored as a project-folder path, never a public URL.
    const proofPrefix = `${issuedInvoice.workspace_id}/${projectId}/payment-proof-`;
    await expect.poll(async () => {
      const { data } = await supabase
        .from('payment_attempts')
        .select('screenshot_url')
        .eq('invoice_id', issuedInvoice.id)
        .order('attempted_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data?.screenshot_url ?? '';
    }, { timeout: 35000 }).toMatch(new RegExp(`^${proofPrefix}[0-9a-f-]{36}\\.png$`));

    // 11. Freelancer verifies Payment from the global invoices page, where the
    // verify dialog resolves the proof path to a scoped signed URL.
    await signInAsFreelancer(page);
    await page.goto('/invoices');
    const invoiceRow = page.locator('tr', { hasText: issuedInvoice.invoice_number }).first();
    await invoiceRow.getByRole('button', { name: 'Verify', exact: true }).click();
    await expect(page.getByRole('link', { name: 'View proof' })).toBeVisible({ timeout: 20000 });
    await page.click('button:has-text("Confirm Payment")');
    await expect.poll(async () => {
      const { data: paidInvoice } = await supabase
        .from('invoices')
        .select('status')
        .eq('project_id', projectId)
        .is('deleted_at', null)
        .single();
      return paidInvoice?.status;
    }, { timeout: 35000 }).toBe('paid');
  });

  test('portal view tracking is throttled to at most one event per hour', async ({ page }) => {
    test.setTimeout(180000);
    // The database caps portal_view events at one per project per hour,
    // even when the same token is opened repeatedly.
    const { data: { user } } = await supabase.auth.getUser();
    const { data: projects } = await supabase
      .from('projects')
      .select('id')
      .eq('workspace_id', (await supabase.from('workspaces').select('id').eq('profile_id', user?.id ?? '').limit(1)).data?.[0]?.id ?? '')
      .is('deleted_at', null)
      .limit(1);

    if (!projects || projects.length === 0) {
      test.skip(true, 'no project to open in the seeded backend');
    }
    const projectId = projects![0].id as string;
    const rawToken = await mintPortalToken(projectId);
    const portalUrl = async () => {
      await page.goto(`/portal/${rawToken}`);
      await page.waitForSelector('button[role="tab"]', { timeout: 35000 });
    };

    const viewCount = async (): Promise<number | null> => {
      const { count, error } = await supabase
        .from('activity_logs')
        .select('id', { count: 'exact', head: true })
        .eq('project_id', projectId)
        .eq('action', 'portal_view');
      return error ? null : (count ?? 0);
    };

    const before = await viewCount();
    await portalUrl();
    await portalUrl();
    const after = await viewCount();

    expect(before).not.toBeNull();
    expect(after).not.toBeNull();
    expect((after ?? 0) - (before ?? 0)).toBeLessThanOrEqual(1);
  });
});
