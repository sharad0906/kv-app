import { expect, test, type Page } from '@playwright/test';
import { API } from '../playwright.config';
import { freshCoach, signIn, tokensFor } from './helpers';

const OWNER = '9000000006';
async function login(page: Page, phone: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await signIn(page, phone);
}
const academyId = async (tok: string) => (await (await fetch(`${API}/academies/mine`, { headers: { authorization: `Bearer ${tok}` } })).json()).id as string;
const members = async (tok: string) => ((await (await fetch(`${API}/academies/mine`, { headers: { authorization: `Bearer ${tok}` } })).json()).coaches as { id: string; displayName: string }[]);

// Academy owner (ACADEMY_ADMIN only): lands on the academy home, never on student/coach onboarding or the location step
test('academy owner: home shows academy, coaches, earnings; no onboarding loop', async ({ page }) => {
  await login(page, OWNER);
  await expect(page.getByTestId('academy-name')).toHaveText('Kochi Smash Academy');
  await expect(page.getByTestId('loc-title')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible();
  await expect(page.getByText('Rahul Menon').first()).toBeVisible();
  await expect(page.getByTestId('academy-earnings')).toBeVisible();
  await expect(page.getByTestId('academy-invite')).toBeVisible();
  await page.getByRole('tab', { name: 'Coaches' }).click();
  await expect(page.getByText('Divya Nair').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Profile' }).click();
  await expect(page.getByTestId('account-name').last()).toContainText('Anita');
});

test('academy owner invites by phone, coach accepts, owner removes', async ({ page }) => {
  const coach = await freshCoach();
  await login(page, OWNER);
  await page.getByRole('tab', { name: 'Coaches' }).click();
  // two tabs stay mounted; the hidden Overview one is inert, so pick the live field
  const phoneField = page.locator('input[aria-label="Mobile number"]:not([inert] *)');
  await expect(phoneField).toHaveCount(1); await page.waitForTimeout(1500); // tab switch + first refetch re-render must settle or the typed value is lost
  await phoneField.fill(coach.phone);
  await page.locator('[role=button]:not([inert] *)', { hasText: 'Send invite' }).click();
  await expect(page.getByText('Invite sent').last()).toBeVisible();
  const ct = await tokensFor(coach.phone);
  const invites = await (await fetch(`${API}/coach/academy-invites`, { headers: { authorization: `Bearer ${ct.accessToken}` } })).json();
  expect(invites.length).toBeGreaterThan(0);
  expect((await fetch(`${API}/coach/academy-invites/${invites[0].id}/accept`, { method: 'POST', headers: { authorization: `Bearer ${ct.accessToken}` } })).ok).toBe(true);
  await page.reload();
  await page.getByRole('tab', { name: 'Coaches' }).click();
  const name = `Acad Coach ${coach.phone.slice(-4)}`;
  await expect(page.getByText(name).first()).toBeVisible();
  await page.locator('[role=button]:not([inert] *)', { hasText: 'Remove' }).last().click();
  await page.getByRole('button', { name: 'Remove coach' }).click();
  await expect.poll(async () => (await members(await tokensFor(OWNER).then((t) => t.accessToken))).some((c) => c.displayName === name), { timeout: 8000 }).toBe(false);
});

test('coach sees the academy invite and accepts it in the app', async ({ page }) => {
  const coach = await freshCoach(); const owner = await tokensFor(OWNER);
  const id = await academyId(owner.accessToken);
  expect((await fetch(`${API}/academies/${id}/invites`, { method: 'POST', headers: { authorization: `Bearer ${owner.accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ phone: coach.phone }) })).ok).toBe(true);
  await login(page, coach.phone);
  await expect(page.getByTestId('academy-invites')).toContainText('Kochi Smash Academy');
  await page.getByRole('button', { name: 'Accept' }).click();
  await expect(page.getByTestId('academy-invites')).toHaveCount(0);
  const name = `Acad Coach ${coach.phone.slice(-4)}`;
  const o2 = await tokensFor(OWNER);
  expect((await members(o2.accessToken)).some((c) => c.displayName === name)).toBe(true);
  const cid = (await members(o2.accessToken)).find((c) => c.displayName === name)!.id;
  await fetch(`${API}/academies/${id}/coaches/${cid}`, { method: 'DELETE', headers: { authorization: `Bearer ${o2.accessToken}` } }); // tidy up the demo academy
});
