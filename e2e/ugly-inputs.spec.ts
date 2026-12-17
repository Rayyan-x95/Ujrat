import { test, expect, type Page } from '@playwright/test';
import { openAsFreelancer, supabase, ensureSession } from './helpers';

function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

test.describe('Ugly inputs — portal tokens', () => {
  for (const path of ['/portal/', '/portal/not-a-real-token', '/portal/%0A%0A', `/portal/${'x'.repeat(500)}`]) {
    test(`garbage portal token ${path.slice(0, 24)} does not crash`, async ({ page }) => {
      const errors = collectPageErrors(page);
      await page.goto(path);
      await expect(page.locator('body')).not.toBeEmpty();
      if (path === '/portal/') {
        // No token segment: router catch-all renders the 404 page.
        await expect(page.locator('main h1').first()).toBeVisible({ timeout: 20000 });
      } else {
        // Planned handling: graceful invalid-token screen, never a crash.
        await expect(page.getByText('Security Token Invalid')).toBeVisible({ timeout: 20000 });
      }
      expect(errors.filter((e) => e.includes('Uncaught'))).toEqual([]);
    });
  }
});

test.describe('Ugly inputs — auth', () => {
  test('wrong password shows an error and stays on login', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'portal-test@example.com');
    await page.fill('input[type="password"]', 'WrongPassword12345!');
    await page.click('button[type="submit"]');
    await expect(page.getByText(/Invalid email or password|Captcha Required/i).first()).toBeVisible({ timeout: 15000 });
    await expect(page).toHaveURL('/login');
  });

  test('malformed email is rejected without navigation', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'not-an-email');
    await page.fill('input[type="password"]', 'whatever12345');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/login');
    await expect(page.getByText(/Invalid email or password|Captcha Required|required/i).first()).toBeVisible({ timeout: 15000 });
  });

  test('signup with mismatched passwords surfaces an error', async ({ page }) => {
    await page.goto('/signup');
    await expect(page.getByRole('button', { name: 'Show password' })).toBeVisible();
    await page.fill('input[type="email"]', `ugly-${Date.now()}@example.com`);
    await page.locator('input[type="password"]').first().fill('ValidPassword123!');
    await page.locator('input[type="password"]').last().fill('OtherPassword123!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/signup');
    await expect(page.locator('text=/do not match|accept the Terms/i').first()).toBeVisible({ timeout: 10000 });
  });

  test('forgot password rejects a malformed email without crashing', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto('/forgot');
    await page.fill('input[type="email"]', 'not-an-email');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/forgot');
    // Filter the WebKit Turnstile cross-protocol artifact on HTTP localhost.
    expect(errors.filter((e) => !e.includes('challenges.cloudflare.com'))).toEqual([]);
  });

  test('keyboard-only: Tab moves email -> password', async ({ page }) => {
    await page.goto('/login');
    const email = page.locator('input[type="email"]');
    await email.click();
    await page.keyboard.press('Tab');
    const focusedType = await page.evaluate(() => document.activeElement?.getAttribute('type'));
    expect(focusedType).toBe('password');
  });
});

test.describe('Ugly inputs — signed-in surfaces', () => {
  test('client with XSS name, new PAN/billing/currency fields persists escaped', async ({ page }) => {
    await ensureSession();
    const dialogs: string[] = [];
    page.on('dialog', async (d) => { dialogs.push(d.message()); await d.dismiss(); });
    const stamp = Date.now();
    const xssName = `<script>alert(1)</script> Ugly ${stamp}`;
    const email = `ugly-${stamp}@example.com`;

    await openAsFreelancer(page);
    await page.goto('/clients');
    await page.getByRole('button', { name: 'Add Client', exact: true }).click();
    await page.getByLabel('Full Name').fill(xssName);
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel('PAN', { exact: true }).fill('ABCDE1234F');
    await page.getByLabel('Billing Address').fill('Flat <b>9</b> & "quotes"');
    await page.getByLabel('Default Currency').selectOption('USD');
    await page.getByRole('button', { name: 'Register Client', exact: true }).click();

    const row = page.locator('tr', { hasText: email });
    await expect(row).toContainText(xssName, { timeout: 20000 });
    expect(dialogs).toEqual([]);

    const { data: created, error } = await supabase
      .from('clients')
      .select('id, name, pan, billing_address, currency')
      .eq('email', email)
      .single();
    if (error) throw error;
    expect(created.name).toBe(xssName);
    expect(created.pan).toBe('ABCDE1234F');
    expect(created.billing_address).toContain('<b>9</b>');
    expect(created.currency).toBe('USD');

    await supabase.from('clients').update({ deleted_at: new Date().toISOString() }).eq('id', created.id);
  });

  test('search boxes survive script tags and 5000-char queries', async ({ page }) => {
    const errors = collectPageErrors(page);
    const dialogs: string[] = [];
    page.on('dialog', async (d) => { dialogs.push(d.message()); await d.dismiss(); });
    await openAsFreelancer(page);

    await page.goto('/clients');
    await page.getByPlaceholder('Search clients by name or company...').fill(`<img src=x onerror=alert(1)>${'a'.repeat(5000)}`);
    await expect(page.getByRole('heading', { name: /clients/i }).first()).toBeVisible({ timeout: 20000 });

    await page.goto('/invoices');
    await page.getByPlaceholder(/search invoices/i).fill('<script>alert(1)</script>');
    await expect(page.locator('body')).not.toBeEmpty();

    expect(dialogs).toEqual([]);
    expect(errors.filter((e) => e.includes('Uncaught'))).toEqual([]);
  });
});
