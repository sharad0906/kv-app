import { expect, test, type Page } from '@playwright/test';
import { API } from '../playwright.config';
import { apiToken, signIn } from './helpers';

async function login(page: Page, phone: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, phone);
}

// Student starts a thread with a coach (API), sends a message in the UI; settings render
test('parent: chat thread send + settings sections', async ({ page }) => {
  const h = { authorization: `Bearer ${await apiToken('9000000002')}`, 'content-type': 'application/json' };
  const s = await (await fetch(`${API}/search/coaches?lat=9.9312&lng=76.2673&radiusKm=20&limit=5`, { headers: h })).json();
  const c = s.items[0];
  const th = await fetch(`${API}/chat/threads`, { method: 'POST', headers: h, body: JSON.stringify({ coachId: c.coachId, sportCode: c.sportCode }) });
  expect(th.ok).toBe(true);
  const tid = (await th.json()).id;
  await fetch(`${API}/chat/threads/${tid}/messages`, { method: 'POST', headers: h, body: JSON.stringify({ body: 'hi coach' }) });
  await login(page, '9000000002');
  await expect(page.getByRole('tab', { name: 'Home' })).toBeVisible();
  await page.goto('/chat');
  await page.getByRole('button', { name: new RegExp(c.displayName) }).first().click();
  const msg = `hello ${Date.now()}`;
  await page.getByLabel('Message').fill(msg);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText(msg)).toBeVisible();
  await page.goto('/');
  await page.getByRole('tab', { name: 'Profile' }).click();
  await expect(page.getByText('Notifications', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Saved coaches').last()).toBeVisible();
});
