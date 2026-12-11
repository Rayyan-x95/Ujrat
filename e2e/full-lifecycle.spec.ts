import { test, expect, type Page } from '@playwright/test';
import type { Session } from '@supabase/supabase-js';
import { supabase, mintPortalToken, createDisposableSession, AUTH_STORAGE_KEY } from './helpers';


// One unique user per run — reusing a fixed email made reruns collide.
const timestamp = Date.now();
const testUserEmail = `e2e-${timestamp}@example.com`;
const testUserPassword = 'password12345';
const testUserName = 'E2E Test User';

let testUserSession: Session | null = null;

async function injectSession(page: Page) {
  if (!testUserSession) throw new Error('Test user session not created yet (beforeAll sign-up missing).');
  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key, value),
    [AUTH_STORAGE_KEY, JSON.stringify(testUserSession)] as const,
  );
}

async function signInAsTestUser(page: Page) {
  await page.context().clearCookies();
  try {
    await page.evaluate(() => {
      window.localStorage.clear();
      window.sessionStorage.clear();
    });
  } catch {
    // ignore
  }
  await injectSession(page);
  await page.goto('/dashboard');
  await page.waitForURL('**/dashboard', { timeout: 35000 });
}

async function clickTab(page: any, tabName: string, isPortal = false) {
  const selector = isPortal
    ? `button[role="tab"]:has-text("${tabName}")`
    : `nav[aria-label="Project workflow"] button:has-text("${tabName}")`;
  const tabButton = page.locator(selector);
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

async function signUpTestUser(page: Page) {
  // UI signup + password sign-in are captcha-gated server-side and cannot
  // complete headlessly; create the disposable user via the admin API and
  // inject its magic-link session instead (see e2e/helpers.ts).
  testUserSession = await createDisposableSession(testUserEmail, testUserName);
  await injectSession(page);
  await page.goto('/dashboard');
  await page.waitForURL('**/dashboard', { timeout: 35000 });
}

async function createClientViaAPI(workspaceId: string, clientData: any) {
  return supabase.from('clients').insert({
    workspace_id: workspaceId,
    ...clientData,
  }).select().single();
}

async function createProjectViaAPI(
  workspaceId: string,
  clientId: string,
  projectData: any,
) {
  return supabase.from('projects').insert({
    workspace_id: workspaceId,
    client_id: clientId,
    ...projectData,
  }).select().single();
}

// Portal tokens are hashed at rest and the UI rotates them whenever the
// freelancer opens a portal link (reveal-once). Refresh before each portal
// visit so the test does not depend on a link an earlier UI action retired.
async function freshPortalUrl() {
  portalUrl = `/portal/${await mintPortalToken(projectId)}`;
  return portalUrl;
}

// Shared fixtures: one workspace/client/project per run, created in
// beforeAll; each test below is independently named and bisectable.
let workspaceId = '';
let clientId = '';
let projectId = '';
let portalToken = '';
let portalUrl = '';

// No retries for lifecycle tests: a failed stage followed by a retry would
// re-run beforeAll and swap in a fresh project, invalidating every prior
// stage. The app has real response times; fail single-attempt and fix the app.
// (The shared fixture also soft-closes prior attempts' projects on setup.)
test.describe.configure({ retries: 0 });

test.describe('Complete Freelancer Business Lifecycle', () => {
  test.beforeAll(async ({ browser }) => {
    // Fixtures for the whole run are built in their own context (per-test
    // `page` fixtures are not allowed in beforeAll).
    const context = await browser.newContext();
    const page = await context.newPage();
    try {
      await signUpTestUser(page);

      const { data: { user } } = await supabase.auth.getUser();
      expect(user?.id).toBeTruthy();

      const { data: workspaces } = await supabase.from('workspaces').select('id').eq('profile_id', user!.id).is('deleted_at', null);
      workspaceId = workspaces?.[0]?.id;
      expect(workspaceId).toBeTruthy();

      await supabase
        .from('workspace_settings')
        .update({ upi_id: 'test-payout@upi' })
        .eq('workspace_id', workspaceId);

      // Retries re-run beforeAll; without cleanup each attempt mints a fresh
      // project and strands stale stages. Soft-delete prior attempts first so
      // every run starts from a clean lifecycle (portal RPCs + list queries
      // all filter out soft-deleted parents).
      const { data: staleProjects } = await supabase
        .from('projects')
        .select('id')
        .eq('workspace_id', workspaceId)
        .is('deleted_at', null);
      for (const stale of staleProjects ?? []) {
        await supabase.rpc('soft_delete_record', {
          p_table: 'projects',
          p_workspace_id: workspaceId,
          p_id: stale.id,
        });
      }

      const clientResult = await createClientViaAPI(workspaceId, {
        name: 'E2E Client Corp',
        email: `client-e2e-${timestamp}@example.com`,
        company: 'E2E Client Corp',
        phone: '+1234567890',
      });
      if (clientResult.error || !clientResult.data) throw clientResult.error || new Error('Client was not created.');
      clientId = clientResult.data.id;
      expect(clientId).toBeTruthy();

      const projectResult = await createProjectViaAPI(workspaceId, clientId, {
        name: 'E2E Test Project',
        budget: 50000,
        timeline_start: '2025-01-15',
        timeline_end: '2025-03-15',
        notes: 'E2E test project for full lifecycle',
      });
      if (projectResult.error || !projectResult.data) throw projectResult.error || new Error('Project was not created.');
      projectId = projectResult.data.id;
      expect(projectId).toBeTruthy();

      portalToken = await mintPortalToken(projectId);
      expect(portalToken).toBeTruthy();
      portalUrl = `/portal/${portalToken}`;
    } finally {
      await context.close();
    }
  });

  test('proposal: freelancer shares, client approves', async ({ page }) => {
    test.setTimeout(120000);
    await signInAsTestUser(page);
    await page.goto(`/projects/${projectId}`);
    await clickTab(page, 'proposal');

    await page.getByLabel('Work included').fill('E2E test scope: Build a dashboard with charts and exports');
    await page.getByLabel('Price (INR)').fill('50000');
    await page.getByLabel('Timeline').fill('4 weeks');
    await page.click('button:has-text("Save Draft")');
    await expect(page.locator('text=Proposal Draft Saved')).toBeVisible({ timeout: 35000 });

    await page.click('button:has-text("Share with Client")');
    await expect(page.locator('text="Proposal Sent to Client"')).toBeVisible({ timeout: 35000 });

    await page.goto(await freshPortalUrl());
    await expect(page.locator('text=E2E Test Project')).toBeVisible({ timeout: 35000 });
    await clickTab(page, 'Proposal', true);
    await expect(page.locator('text=Approve Proposal')).toBeVisible();
    await page.click('button:has-text("Approve Proposal")');
    await expect(page.locator('text=Proposal Approved')).toBeVisible({ timeout: 35000 });
  });

  test('contract: freelancer publishes, client signs', async ({ page }) => {
    test.setTimeout(120000);
    await signInAsTestUser(page);
    await page.goto(`/projects/${projectId}`);
    await clickTab(page, 'contract');
    await page.click('button:has-text("Send Contract to Client")');
    await expect(page.locator('text=Contract Shared with Client')).toBeVisible({ timeout: 35000 });

    await page.goto(await freshPortalUrl());
    await clickTab(page, 'Contract', true);

    // SignaturePad gates on: typed name (>=2 chars) + legal-acknowledgement
    // checkbox + drawn-or-typed mode. Use typed mode so no canvas drawing
    // is required.
    await page.click('button:has-text("Type")');
    await page.fill('input[placeholder="Type your full legal name"], input[placeholder="e.g. Rahul Sharma"]', 'E2E Test Client');
    await page.check('input[type="checkbox"]');
    await page.click('button:has-text("Sign & Authorize Contract")');
    await expect(page.locator('text=Agreement Signed')).toBeVisible({ timeout: 35000 });

    const { data: contract } = await supabase.from('contracts').select('id').eq('project_id', projectId).is('deleted_at', null).single();
    expect(contract?.id).toBeTruthy();
  });

  test('invoice → payment submission → freelancer verification → paid', async ({ page }) => {
    test.setTimeout(120000);
    await signInAsTestUser(page);
    await page.goto(`/projects/${projectId}`);
    await clickTab(page, 'invoices');
    await page.click('button:has-text("Generate Invoice")');
    await page.click('button:has-text("Compute & Create splits")');
    await expect(page.locator('p:has-text("INV-")')).toBeVisible({ timeout: 35000 });

    // New invoices are drafts; issue it so the client portal can see and pay.
    await page.click('button:has-text("Issue to Client")');
    await expect(page.locator('text=Invoice Issued')).toBeVisible({ timeout: 35000 });

    const { data: invoice } = await supabase.from('invoices')
      .select('id, invoice_number, total')
      .eq('project_id', projectId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    if (!invoice) throw new Error('Invoice was not created.');
    expect(invoice.id).toBeTruthy();

    await page.goto(await freshPortalUrl());
    await clickTab(page, 'Invoices', true);
    await page.click(`p:has-text("${invoice.invoice_number}")`);
    const lifecycleUtr = String(Math.floor(100000000000 + Math.random() * 900000000000));
    await page.fill('input[placeholder="e.g. 423156789012"]', lifecycleUtr);
    await page.click('button:has-text("Submit UTR for Verification")');
    // The portal fires the toast from two layers; only the visible one matters.
    await expect(page.locator('text=Payment Submitted').first()).toBeVisible({ timeout: 35000 });

    await signInAsTestUser(page);
    await page.goto(`/projects/${projectId}`);
    await clickTab(page, 'invoices');
    await page.click('button:has-text("View")');
    await page.click('button:has-text("Confirm Payment")');
    await expect.poll(async () => {
      const { data: paidInvoice } = await supabase.from('invoices').select('status').eq('id', invoice.id).single();
      return paidInvoice?.status;
    }, { timeout: 35000 }).toBe('paid');
  });

  test('deliverables: upload while paid, client can download', async ({ page }) => {
    test.setTimeout(120000);
    await signInAsTestUser(page);
    await page.goto(`/projects/${projectId}`);
    await clickTab(page, 'deliverables');

    // The tab data loads async: wait until either the lock screen or the
    // upload panel is actually on screen before deciding (isVisible() right
    // after navigating races the fetch).
    const activateBtn = page.locator('button:has-text("Activate Project Work")');
    const cloudBtn = page.locator('button:has-text("Cloud Link")');
    await expect(activateBtn.or(cloudBtn)).toBeVisible({ timeout: 35000 });
    if (await activateBtn.isVisible()) {
      await activateBtn.click();
      await expect(page.locator('text=Project Active')).toBeVisible({ timeout: 35000 });
    }

    await cloudBtn.click();

    await page.getByLabel('Deliverable Name / Title').fill('Final Dashboard Build');
    await page.getByLabel('Cloud URL').fill('https://example.com/deliverable.zip');
    await page.click('button:has-text("Add Link Deliverable")');
    await expect(page.locator('text="External link saved as deliverable"').or(page.locator('text="Deliverable link \\"Final Dashboard Build\\" added successfully"'))).toBeVisible({ timeout: 35000 });

    // Exercise the private file upload path in addition to external links.
    await page.getByRole('button', { name: 'Upload File', exact: true }).click();
    await page.locator('input[type="file"]').setInputFiles({
      name: 'Final Dashboard.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\nlocal e2e deliverable\n%%EOF'),
    });
    await expect(page.getByText('Final Dashboard.pdf', { exact: true }).first()).toBeVisible({ timeout: 35000 });

    await page.goto(await freshPortalUrl());
    await clickTab(page, 'Deliverables', true);
    await expect(page.locator('text=Final Dashboard Build')).toBeVisible();
    await expect(page.getByText('Final Dashboard.pdf', { exact: true }).first()).toBeVisible();

    const fileRow = page.locator('div.flex.justify-between.items-center').filter({ hasText: 'Final Dashboard.pdf' }).last();
    // Firefox may treat the signed PDF navigation as a download (no 'response'
    // event on the context), so the popup URL is the reliable signal; the
    // response capture stays as a best-effort ok() check when it fires.
    const signedFileResponsePromise = page.context().waitForEvent('response', (response) =>
      /\/storage\/v1\/object\/sign\/deliverables\//.test(response.url()),
    ).catch(() => null);
    const filePopupPromise = page.waitForEvent('popup');
    const downloadPromise = page.context().waitForEvent('download', { timeout: 20000 }).catch(() => null);
    await fileRow.getByRole('button', { name: 'Download', exact: true }).click();
    const [filePopup, signedFileResponse, download] = await Promise.all([
      filePopupPromise,
      signedFileResponsePromise,
      downloadPromise,
    ]);
    if (signedFileResponse) expect(signedFileResponse.ok()).toBe(true);
    let navigated = false;
    try {
      await filePopup.waitForURL(/\/storage\/v1\/object\/sign\/deliverables\//, { timeout: 15000 });
      navigated = true;
    } catch { /* Firefox may handle the PDF as a download instead of navigating */ }
    if (!navigated) {
      expect(download, 'signed download should navigate or download').toBeTruthy();
      if (download) expect(download.url()).toMatch(/\/storage\/v1\/object\/sign\/deliverables\//);
    }
    await filePopup.close().catch(() => { /* popup may already be gone on download */ });

    // The freelancer can remove a shared link from the client portal.
    await signInAsTestUser(page);
    await page.goto(`/projects/${projectId}`);
    await clickTab(page, 'deliverables');
    const linkRow = page.locator('div.flex.justify-between.items-center').filter({ hasText: 'Final Dashboard Build' }).last();
    await linkRow.getByRole('button', { name: 'Remove', exact: true }).click();
    const removeDialog = page.getByRole('dialog', { name: 'Remove Deliverable' });
    await removeDialog.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(page.getByText('Final Dashboard Build', { exact: true })).toHaveCount(0);
  });

  test('negative: invalid portal token shows an error, never project data', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/portal/not-a-real-token');
    await expect(page.locator('text=E2E Test Project')).not.toBeVisible();
    // Hydration + the portal RPC round-trip both take a moment.
    await expect(page.locator('body')).toContainText(/invalid|not found|error/i, { timeout: 35000 });
  });
});
