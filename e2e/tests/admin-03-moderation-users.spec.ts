import { expect, test } from '@playwright/test';
import { loginAdminVia } from './helpers';

test('admin: moderation tabs and user search with suspend validation', async ({ page }) => {
  await loginAdminVia(page);
  await page.goto('/moderation');
  await expect(page.getByRole('heading', { name: /A05/ })).toBeVisible();
  for (const tab of ['Reviews', 'Reports', 'Sport requests']) await expect(page.getByRole('tab', { name: tab })).toBeVisible();
  await page.getByRole('tab', { name: 'Published' }).click();
  await expect(page.getByText('Loading…').or(page.getByText('No reviews here.')).or(page.getByRole('button', { name: 'Hide' }).first())).toBeVisible();
  await page.getByRole('tab', { name: 'Reports' }).click();
  await expect(page.getByText('No reports here.').or(page.getByRole('button', { name: 'Dismiss' }).first())).toBeVisible();
  await page.getByRole('tab', { name: 'Sport requests' }).click();
  await expect(page.getByText('No sport requests yet.').or(page.getByText(/not available on this server yet/)).or(page.locator('main').getByText(/\w+ \d+/).first())).toBeVisible();

  // GET /admin/users + /suspend are in the contract but not implemented on HEAD (THREAD AD-05): stub them to exercise the UI
  await page.route('**/v1/admin/users?*', (r) => r.fulfill({ json: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Ravi Kumar', phone: '+919000000003', roles: ['COACH'], isSuspended: false }] }));
  await page.goto('/users');
  await expect(page.getByRole('heading', { name: /A02/ })).toBeVisible();
  await page.getByLabel('Search by name or phone').fill('Ravi');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('button', { name: 'Suspend' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Suspend' }).first().click();
  await expect(page.getByRole('alert').filter({ hasText: 'A reason is required' })).toBeVisible();
});
