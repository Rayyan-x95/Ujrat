import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('should display login form with all fields', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Sign in to your workspace' })).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should navigate to signup page', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL('/signup');
    await expect(page.getByRole('heading', { name: 'Create your workspace' })).toBeVisible();
  });

  test('should navigate to forgot password page', async ({ page }) => {
    await page.click('text=Forgot password?');
    await expect(page).toHaveURL('/forgot');
    await expect(page.locator('text=Reset Password')).toBeVisible();
  });

  test('should show validation error for empty email', async ({ page }) => {
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Email address is required')).toBeVisible();
  });

  test('should show validation error for short password on signup', async ({ page }) => {
    await page.goto('/signup');
    // Wait for the client-rendered password toggle: fills before hydration
    // hit a not-yet-wired form and silently no-op'd the submit handler.
    await expect(page.getByRole('button', { name: 'Show password' })).toBeVisible();
    await page.fill('input[type="email"]', 'test@example.com');
    await page.locator('input[type="password"]').first().fill('123');
    await page.locator('input[type="password"]').last().fill('123');
    await page.click('button[type="submit"]');
    await expect(page.getByText('Password must be at least 12 characters.', { exact: true })).toBeVisible();
  });

  test('should require accepting Terms and Privacy Policy on signup', async ({ page }) => {
    await page.goto('/signup');
    await expect(page.getByRole('button', { name: 'Show password' })).toBeVisible();
    await page.fill('input[type="email"]', 'test@example.com');
    await page.locator('input[type="password"]').first().fill('ValidPassword123!');
    await page.locator('input[type="password"]').last().fill('ValidPassword123!');
    await page.click('button[type="submit"]');
    await expect(page.getByText('Please accept the Terms of Service and Privacy Policy to create an account.', { exact: true })).toBeVisible();
  });
});
