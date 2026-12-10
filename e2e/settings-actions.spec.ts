import { test, expect } from '@playwright/test';
import { ensureSession, openAsFreelancer, supabase, AUTH_STORAGE_KEY, TEST_PASSWORD } from './helpers';

test.describe('Workspace settings actions', () => {
  test('profile, banking, and GST settings save and persist', async ({ page }) => {
    const session = await ensureSession();
    const marker = Date.now();
    await openAsFreelancer(page);

    await page.goto('/settings/profile');
    await page.getByLabel('Display Full Name').fill(`Settings Audit ${marker}`);
    await page.getByRole('button', { name: 'Save Changes', exact: true }).click();
    await expect.poll(async () => {
      const { data } = await supabase.from('profiles').select('full_name').eq('id', session.user.id).single();
      return data?.full_name;
    }).toBe(`Settings Audit ${marker}`);

    await page.getByRole('navigation', { name: 'Settings sections' }).getByRole('button', { name: 'Banking & UPI' }).click();
    await page.getByLabel('UPI ID / Virtual Payment Address *').fill(`audit${marker}@upi`);
    await page.getByLabel('Billing Business Name *').fill(`Audit Studio ${marker}`);
    await page.getByLabel('Official Bank Name').fill('Local Test Bank');
    await page.getByLabel('Account Number').fill('123456789012');
    await page.getByLabel('Bank IFSC Code').fill('HDFC0000123');
    await page.getByRole('button', { name: 'Save Banking Info', exact: true }).click();
    const { data: workspaces, error: workspaceError } = await supabase
      .from('workspaces')
      .select('id')
      .eq('profile_id', session.user.id)
      .is('deleted_at', null)
      .limit(1);
    if (workspaceError) throw workspaceError;
    const workspaceId = workspaces?.[0]?.id;
    expect(workspaceId).toBeTruthy();
    await expect.poll(async () => {
      const { data } = await supabase
        .from('workspace_settings')
        .select('upi_id, company_name, bank_name, bank_account_no, bank_ifsc')
        .eq('workspace_id', workspaceId!)
        .single();
      return data?.upi_id;
    }).toBe(`audit${marker}@upi`);
    const { data: bank } = await supabase
      .from('workspace_settings')
      .select('company_name, bank_name, bank_account_no, bank_ifsc')
      .eq('workspace_id', workspaceId!)
      .single();
    expect(bank).toMatchObject({
      company_name: `Audit Studio ${marker}`,
      bank_name: 'Local Test Bank',
      bank_account_no: '123456789012',
      bank_ifsc: 'HDFC0000123',
    });

    await page.getByRole('navigation', { name: 'Settings sections' }).getByRole('button', { name: 'Branding & GST' }).click();
    await page.getByLabel('GSTIN (Tax Identification Number)').fill('29ABCDE1234F1Z5');
    await page.getByLabel('GST Tax Scheme').selectOption('composition');
    await page.getByLabel('Default TDS Section').selectOption('194J');
    await page.getByLabel('Office Phone Number').fill('9876543210');
    await page.getByLabel('Registered Office Address').fill('12 Test Street, Bengaluru, Karnataka 560001');
    await page.getByRole('button', { name: 'Save GST Settings', exact: true }).click();
    await expect.poll(async () => {
      const { data } = await supabase
        .from('workspace_settings')
        .select('gstin, tax_scheme, default_tds_section, phone, address')
        .eq('workspace_id', workspaceId!)
        .single();
      return data?.tax_scheme;
    }).toBe('composition');
    const { data: tax } = await supabase
      .from('workspace_settings')
      .select('gstin, is_gst_registered, default_tds_section, phone, address')
      .eq('workspace_id', workspaceId!)
      .single();
    expect(tax).toMatchObject({
      gstin: '29ABCDE1234F1Z5',
      is_gst_registered: true,
      default_tds_section: '194J',
      phone: '9876543210',
      address: '12 Test Street, Bengaluru, Karnataka 560001',
    });

    await page.getByRole('button', { name: 'Sign Out / Exit Workspace', exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('password validation and password update work', async ({ page }) => {
    test.setTimeout(120000);
    // Change a disposable account's password. Local Supabase rejects reusing
    // a previous password, and this account is isolated from later browser
    // projects that use the shared seeded login.
    const email = `password-audit-${Date.now()}@example.com`;
    const signup = await supabase.auth.signUp({
      email,
      password: TEST_PASSWORD,
      options: { data: { full_name: 'Password Audit User' } },
    });
    if (signup.error) throw signup.error;
    let session = signup.data.session;
    if (!session) {
      const login = await supabase.auth.signInWithPassword({ email, password: TEST_PASSWORD });
      if (login.error) throw login.error;
      session = login.data.session;
    }
    if (!session) throw new Error('Disposable password test account has no session.');
    await page.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [AUTH_STORAGE_KEY, JSON.stringify(session)] as const);
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: 'Dashboard' }).first()).toBeVisible({ timeout: 35000 });
    await page.goto('/settings/security');
    await page.getByLabel('New Password', { exact: true }).fill('short');
    await page.getByLabel('Confirm New Password').fill('short');
    await page.getByRole('button', { name: 'Update Password', exact: true }).click();
    await expect(page.getByText('Password must be at least 12 characters.', { exact: true })).toBeVisible();

    await page.getByLabel('New Password', { exact: true }).fill('LongLocalAuditPassword2026!');
    await page.getByLabel('Confirm New Password').fill('DifferentLocalAuditPassword2026!');
    await page.getByRole('button', { name: 'Update Password', exact: true }).click();
    await expect(page.getByText('New passwords do not match.', { exact: true })).toBeVisible();

    const temporaryPassword = 'LongLocalAuditPassword2026!';
    await page.getByLabel('Confirm New Password').fill(temporaryPassword);
    await page.getByRole('button', { name: 'Update Password', exact: true }).click();
    await expect(page.getByText('Password Updated', { exact: true })).toBeVisible({ timeout: 10000 });
    const updatedLogin = await supabase.auth.signInWithPassword({ email, password: temporaryPassword });
    expect(updatedLogin.error).toBeNull();
  });
});
