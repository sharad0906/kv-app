import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

// Demo coach (seed:demo): S08 dashboard -> S23 earnings -> S24 students
test('coach: dashboard, earnings and students on seeded data', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, '9000000003');
  await expect(page.getByTestId('dash-greeting')).toHaveText('Ravi');
  await expect(page.getByText('Collected this month')).toBeVisible();
  await expect(page.getByText('Occupancy')).toBeVisible();
  await expect(page.getByText('Coach Score').first()).toBeVisible();
  await page.getByRole('button', { name: /Earnings & payouts/ }).click();
  await expect(page.getByTestId('earn-month')).toBeVisible();
  await expect(page.getByText('Net payout')).toBeVisible();
  await page.getByRole('button', { name: 'Previous month' }).click();
  await expect(page.getByText('Net payout')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('tab', { name: 'Students' }).click();
  await expect(page.getByText('My students')).toBeVisible();
  await expect(page.getByText(/% attendance/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Renewal due' }).click();
  await page.getByRole('button', { name: 'All', exact: true }).click();
});
