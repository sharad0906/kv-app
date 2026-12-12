import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers';

async function login(page: Page, phone: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, phone);
}

// Regression: owner saw an empty Profile. Every demo login must reach Home and show real profile data.
const logins: [string, string, string][] = [['student 9000000001', '9000000001', 'Sneha Menon'], ['parent 9000000002', '9000000002', 'Lakshmi'], ['coach 9000000003', '9000000003', 'Ravi Kumar']];
for (const [label, phone, name] of logins) {
  test(`profile shows data: ${label}`, async ({ page }) => {
    await login(page, phone);
    await expect(page.getByRole('tab', { name: 'Profile' })).toBeVisible();
    await page.getByRole('tab', { name: 'Profile' }).click();
    await expect(page.getByTestId('account-name').last()).toContainText(name.split(' ')[0]);
    await expect(page.getByText('Notifications', { exact: true }).last()).toBeVisible();
    await expect(page.getByText('Reminders', { exact: true }).last()).toBeVisible(); // toggle labels are visible text
    if (!label.startsWith('coach')) await expect(page.getByText(/Add sport|rating/).first()).toBeVisible();
  });
}
test('rebrand: role screen shows Whistle-Up', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Whistle-Up').first()).toBeVisible();
  await expect(page.getByText('KhelVeer')).toHaveCount(0);
});

test('home: sports-community layout for a student with data', async ({ page }) => {
  await login(page, '9000000001');
  await expect(page.getByTestId('home-greeting')).toContainText('Sneha');
  await page.getByText('Training', { exact: true }).click(); // persona switch: both roles open on Playing
  await expect(page.getByTestId('next-session')).toBeVisible();
  await expect(page.getByTestId('countdown')).toContainText(/Starts (in|today|tomorrow)|Live now/);
  await expect(page.getByText('Your badges')).toBeVisible();
});
