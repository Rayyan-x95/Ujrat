import { test, expect } from '@playwright/test';
import { signInAsFreelancer } from './helpers';

const PUBLIC_ROUTES = [
  '/',
  '/pricing',
  '/features',
  '/gst',
  '/upi',
  '/contracts',
  '/docs',
  '/contact',
  '/status',
  '/faq',
  '/privacy',
  '/terms',
  '/security',
  '/login',
  '/signup',
  '/forgot',
];

const WORKSPACE_ROUTES = [
  '/dashboard',
  '/projects',
  '/clients',
  '/invoices',
  '/payments',
  '/settings',
];

test.describe('Application route smoke checks', () => {
  test('all public and auth pages render their main heading', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    for (const route of PUBLIC_ROUTES) {
      await page.goto(route);
      await expect(page.locator('main h1').first(), `${route} should render a page heading`).toBeVisible({ timeout: 25000 });
      // The prerendered heading can appear before React finishes loading its
      // lazy route module. Let hydration settle before navigating away so
      // this smoke test doesn't turn an interrupted import into a page error.
      // Not networkidle: the Turnstile iframe on auth routes keeps the
      // network busy indefinitely, so that state never settles headlessly.
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(300);
    }

    // WebKit throws a cross-protocol pageerror for the Turnstile HTTPS
    // iframe on the HTTP localhost origin; production is HTTPS-only so
    // this cannot occur there. Filter that exact artifact.
    expect(pageErrors.filter((e) => !e.includes('challenges.cloudflare.com'))).toEqual([]);
  });

  test('all primary workspace sections render after sign in', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await signInAsFreelancer(page);

    for (const route of WORKSPACE_ROUTES) {
      await page.goto(route);
      await expect(page.locator('main h1').first(), `${route} should render a page heading`).toBeVisible({ timeout: 25000 });
    }

    expect(pageErrors).toEqual([]);
  });
});
