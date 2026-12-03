import { expect, test, type Page } from '@playwright/test';
import { API } from '../playwright.config';
import { apiToken, signIn, uniquePhone, chooseCityIfAsked } from './helpers';

/** An adult-eligible, open-gender batch with seats from the demo seed (seed:demo). */
async function openBatch(): Promise<string> {
  const h = { authorization: `Bearer ${await apiToken('9000000001')}` };
  const s = await (await fetch(`${API}/search/coaches?lat=9.9312&lng=76.2673&radiusKm=20&limit=20`, { headers: h })).json();
  for (const c of s.items) {
    const bs = await (await fetch(`${API}/coaches/${c.coachId}/batches`, { headers: h })).json();
    const b = bs.find((x: { minAge: number; maxAge: number; gender: string; seatsLeft: number }) => x.minAge <= 30 && x.maxAge >= 30 && x.gender === 'OPEN' && x.seatsLeft > 0);
    if (b) return b.id;
  }
  throw new Error('no open batch in seed data');
}
async function newStudent(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, uniquePhone('9'));
  await page.getByLabel('First name').fill('Meera'); await page.getByLabel('Last name').fill('K');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await chooseCityIfAsked(page);
  await page.getByRole('checkbox', { name: /^Volleyball/ }).click();
  await page.getByRole('button', { name: /^Continue · 1 sport/ }).click();
  await expect(page.getByRole('tab', { name: 'Home' })).toBeVisible();
}

// AGENTS-FE flow 1 (M2): enrol -> pay (dev gateway) -> success -> invoice -> sessions/payments -> refund request
test('student: enrol -> pay -> invoice -> refund request', async ({ page }) => {
  const batchId = await openBatch();
  await newStudent(page);
  await page.goto(`/enrol/${batchId}`);
  await expect(page.getByText('Total')).toBeVisible();
  await page.getByRole('button', { name: /^Pay ₹/ }).click();
  await page.getByRole('button', { name: 'Simulate payment success (dev)' }).click();
  await expect(page.getByTestId('pay-success')).toBeVisible({ timeout: 30_000 });
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Download invoice' }).click()]);
  expect(popup.url()).toContain('/files/invoices');
  await page.getByRole('button', { name: 'View my sessions' }).click();
  await page.getByRole('tab', { name: 'Payments' }).click();
  await expect(page.getByText('Active enrolments')).toBeVisible();
  await page.getByRole('button', { name: 'Request refund' }).first().click();
  await expect(page.getByTestId('refund-amount')).toBeVisible();
  await page.getByRole('button', { name: 'Request refund' }).last().click();
  await expect(page.getByTestId('refund-done')).toBeVisible();
});

test('student: payment failure shows retry', async ({ page }) => {
  const batchId = await openBatch();
  await newStudent(page);
  await page.goto(`/enrol/${batchId}`);
  await page.getByRole('button', { name: /^Pay ₹/ }).click();
  await page.getByRole('button', { name: 'Simulate payment failure (dev)' }).click();
  await expect(page.getByTestId('pay-failed')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});
