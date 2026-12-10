import { readFileSync } from 'node:fs';
import { test, expect, type Browser } from '@playwright/test';
import { ensureSession, openAsFreelancer, supabase, mintPortalToken } from './helpers';

async function submitPortalPayment(browser: Browser, token: string, invoiceNumber: string, utr: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto(`/portal/${token}`);
    const invoicesTab = page.getByRole('tab', { name: 'Invoices' });
    await expect(invoicesTab).toBeVisible();
    await invoicesTab.click();
    await page.getByText(invoiceNumber, { exact: true }).click();
    await page.getByPlaceholder('e.g. 423156789012').fill(utr);
    await page.getByRole('button', { name: 'Submit UTR for Verification' }).click();
    await expect(page.getByText('Payment Submitted').first()).toBeVisible();
  } finally {
    await context.close();
  }
}

test('invoice draft editing/deletion, issue, print, tax reports, CSV export, and payment reconciliation', async ({ page, browser }) => {
  test.setTimeout(180000);
  const session = await ensureSession();
  const marker = Date.now();
  const clientEmail = `invoice-audit-${marker}@example.com`;
  const projectName = `Invoice Audit Project ${marker}`;
  const firstInvoiceNumber = `INV-AUDIT-${marker}-A`;
  const secondInvoiceNumber = `INV-AUDIT-${marker}-B`;
  const { data: workspaces, error: workspaceError } = await supabase
    .from('workspaces')
    .select('id')
    .eq('profile_id', session.user.id)
    .is('deleted_at', null)
    .limit(1);
  if (workspaceError) throw workspaceError;
  const workspaceId = workspaces?.[0]?.id;
  expect(workspaceId).toBeTruthy();
  const { error: settingsError } = await supabase
    .from('workspace_settings')
    .update({ company_name: 'Local Invoice Audit Studio', upi_id: 'invoice-audit@upi', gstin: '29ABCDE1234F1Z5', state: 'Karnataka', address: '12 Test Street, Bengaluru, Karnataka 560001', tax_scheme: 'regular', is_gst_registered: true })
    .eq('workspace_id', workspaceId!);
  if (settingsError) throw settingsError;

  const { data: client, error: clientError } = await supabase
    .from('clients')
    .insert({ workspace_id: workspaceId!, name: `Invoice Audit Client ${marker}`, company: 'Invoice Audit Co', email: clientEmail, country: 'India', state: 'Karnataka' })
    .select('id')
    .single();
  if (clientError) throw clientError;
  const { data: project, error: projectError } = await supabase
    .from('projects')
    .insert({ workspace_id: workspaceId!, client_id: client.id, name: projectName, budget: 5000, status: 'approved' })
    .select('id')
    .single();
  if (projectError) throw projectError;

  await openAsFreelancer(page);
  await page.goto(`/projects/${project.id}?tab=invoices`);
  await page.getByRole('button', { name: 'Generate Invoice', exact: true }).click();
  await page.getByLabel('Invoice Number Reference').fill(firstInvoiceNumber);
  await page.getByLabel('Milestone Value (INR)').fill('1000');
  await page.getByLabel('Invoice Public Memo / Bank details').fill('First draft from audit');
  await page.getByRole('button', { name: 'Compute & Create splits', exact: true }).click();
  await expect(page.getByText(firstInvoiceNumber, { exact: true })).toBeVisible();
  const { data: firstInvoice, error: firstInvoiceError } = await supabase
    .from('invoices')
    .select('id, status, total')
    .eq('project_id', project.id)
    .eq('invoice_number', firstInvoiceNumber)
    .single();
  if (firstInvoiceError) throw firstInvoiceError;
  expect(firstInvoice.status).toBe('draft');
  expect(Number(firstInvoice.total)).toBeGreaterThan(1000);

  await page.getByRole('button', { name: 'Generate Invoice', exact: true }).click();
  await page.getByLabel('Invoice Number Reference').fill(secondInvoiceNumber);
  await page.getByLabel('Milestone Value (INR)').fill('2000');
  await page.getByLabel('Invoice Public Memo / Bank details').fill('Second draft for edit/delete');
  await page.getByRole('button', { name: 'Compute & Create splits', exact: true }).click();
  await expect(page.getByText(secondInvoiceNumber, { exact: true })).toBeVisible();
  const { data: secondInvoice, error: secondInvoiceError } = await supabase
    .from('invoices')
    .select('id, status')
    .eq('project_id', project.id)
    .eq('invoice_number', secondInvoiceNumber)
    .single();
  if (secondInvoiceError) throw secondInvoiceError;

  await page.goto('/invoices');
  const firstRow = page.locator('tr', { hasText: firstInvoiceNumber });
  const secondRow = page.locator('tr', { hasText: secondInvoiceNumber });
  await expect(firstRow).toBeVisible();
  await expect(secondRow).toBeVisible();

  await firstRow.getByRole('button', { name: 'Issue', exact: true }).click();
  await expect.poll(async () => {
    const { data } = await supabase.from('invoices').select('status').eq('id', firstInvoice.id).single();
    return data?.status;
  }).toBe('sent');

  await page.locator('tr', { hasText: firstInvoiceNumber })
    .getByRole('button', { name: `Actions for invoice ${firstInvoiceNumber}` }).click();
  const printPagePromise = page.waitForEvent('popup');
  await page.getByRole('menuitem', { name: 'Print', exact: true }).click();
  const printPage = await printPagePromise;
  await expect(printPage).toHaveURL(/\/portal\/[^/]+\/invoice\/[^/]+\/print/);
  await expect(printPage.getByText(firstInvoiceNumber, { exact: true })).toBeVisible();
  await printPage.close();

  await page.goto('/invoices');
  const editableRow = page.locator('tr', { hasText: secondInvoiceNumber });
  await editableRow.getByRole('button', { name: `Actions for invoice ${secondInvoiceNumber}` }).click();
  await page.getByRole('menuitem', { name: 'Edit draft', exact: true }).click();
  await page.getByLabel('Description', { exact: true }).fill('Edited audit line item');
  await page.getByLabel('Rate (INR)', { exact: true }).fill('2500');
  await page.getByRole('button', { name: 'Save & Recalculate', exact: true }).click();
  await expect.poll(async () => {
    const { data } = await supabase.from('invoice_items').select('description, rate').eq('invoice_id', secondInvoice.id).single();
    return data?.description;
  }).toBe('Edited audit line item');

  await editableRow.getByRole('button', { name: `Actions for invoice ${secondInvoiceNumber}` }).click();
  await page.getByRole('menuitem', { name: 'Delete draft', exact: true }).click();
  await page.getByRole('button', { name: 'Delete Invoice', exact: true }).click();
  await expect(page.locator('tr', { hasText: secondInvoiceNumber })).toHaveCount(0);
  const { data: hiddenDraft } = await supabase.from('invoices').select('id').eq('id', secondInvoice.id).maybeSingle();
  expect(hiddenDraft).toBeNull();

  await page.getByRole('button', { name: 'GST Tax Report', exact: true }).click();
  const report = page.getByRole('dialog', { name: 'GST and Tax Compliance Reports' });
  await expect(report).toBeVisible();
  for (const tab of ['GSTR-1 Outward', 'GSTR-3B Summary', 'TDS (194J/194C)', 'LUT Exports']) {
    await report.getByRole('button', { name: tab, exact: true }).click();
  }
  await report.getByRole('button', { name: 'Close report', exact: true }).click();

  const csvPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export GSTR-1 (CSV)', exact: true }).click();
  const csv = await csvPromise;
  expect(readFileSync((await csv.path())!, 'utf8')).toContain(firstInvoiceNumber);

  const portalToken = await mintPortalToken(project.id);
  const utr = String(Math.floor(100000000000 + Math.random() * 900000000000));
  await submitPortalPayment(browser, portalToken, firstInvoiceNumber, utr);
  await page.goto('/payments');
  const pendingRow = page.locator('tr', { hasText: utr });
  await expect(pendingRow).toBeVisible();
  await pendingRow.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Reconcile UPI Transaction' })).toBeVisible();
  await page.getByRole('button', { name: 'Verify Settlement', exact: true }).click();
  await expect.poll(async () => {
    const { data } = await supabase.from('payments').select('status').eq('transaction_reference', utr).single();
    return data?.status;
  }).toBe('completed');
  const { data: paid } = await supabase.from('invoices').select('status').eq('id', firstInvoice.id).single();
  expect(paid?.status).toBe('paid');
});
