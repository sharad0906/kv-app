import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers';

async function login(page: Page, phone: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, phone);
}

// Coach: students -> coach-side player view (S07 variant) -> assess (S21) -> saved
test('coach: open a student, see rating/skills, save an assessment', async ({ page }) => {
  await login(page, '9000000003');
  await expect(page.getByTestId('dash-greeting')).toHaveText('Ravi');
  await page.getByRole('tab', { name: 'Students' }).click();
  await page.getByText(/% attendance/).first().click();
  await page.getByRole('button', { name: 'Open profile' }).click();
  await expect(page.getByTestId('player-name')).toBeVisible();
  await expect(page.getByText(/skills$/).first()).toBeVisible();
  await page.getByTestId('assess-cta').click();
  await expect(page.getByText('Score every skill from 1 to 10.')).toBeVisible();
  const cur = Number(await page.getByTestId('score-SERVE').innerText()); // nudge up, or down at the 10 cap, so reruns stay valid
  await page.getByRole('button', { name: cur >= 10 ? /^Serve −$/ : /^Serve \+$/ }).click();
  await page.getByTestId('assess-save').click();
  await expect(page.getByText('Assessment saved')).toBeVisible();
});

// Parent: Profile tab shows the S07 summary for the active child, switcher changes the player
test('parent: profile tab shows player rating and switches child', async ({ page }) => {
  await login(page, '9000000002');
  await page.getByRole('tab', { name: 'Profile' }).click();
  await expect(page.getByTestId('player-name')).toBeVisible();
  await page.getByRole('radio', { name: /Kabir/ }).last().click();
  await expect(page.getByTestId('player-name')).toContainText('Kabir');
  await expect(page.getByText('Attendance').first()).toBeVisible();
});
