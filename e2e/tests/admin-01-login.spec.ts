import { expect, test } from '@playwright/test';
import { loginAdminVia, uniquePhone } from './helpers';

test('non-admin is rejected, admin lands on the verification queue', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Mobile number').fill(uniquePhone('7'));
  await page.getByRole('button', { name: 'Send OTP' }).click();
  await page.getByLabel('One-time code').fill('123456');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('This console is for platform admins only.')).toBeVisible();
  await page.getByLabel('One-time code').fill('123456');
  // unauthenticated console routes bounce to /login
  await page.goto('/verification');
  await expect(page).toHaveURL(/\/login/);
  // admin session (seeded via the API to stay under the OTP send limit; the OTP form itself was exercised above)
  await loginAdminVia(page);
  await page.goto('/verification');
  await expect(page.getByRole('heading', { name: /Verification queue/ })).toBeVisible();
  for (const n of ['Users', 'Refunds & disputes', 'Sports & config', 'Moderation', 'Payouts', 'Academies']) await expect(page.getByRole('link', { name: new RegExp(n) })).toBeVisible();
});
