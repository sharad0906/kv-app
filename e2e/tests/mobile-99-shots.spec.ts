import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers';

const OUT = process.env.SHOTS_DIR ?? 'shots/before';
async function login(page: Page, phone: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, phone);
  await page.waitForTimeout(2500);
}
const roles: [string, string, string[]][] = [
  ['student', '9000000001', ['Home', 'Discover', 'Sessions', 'Rankings', 'Profile']],
  ['parent', '9000000002', ['Home', 'Discover', 'Sessions', 'Rankings', 'Profile']],
  ['student-new', '9000000004', ['Home', 'Discover', 'Sessions', 'Rankings', 'Profile']],
  ['coach-new', '9000000005', ['Dashboard', 'Schedule', 'Students', 'Rankings', 'Profile']],
  ['coach', '9000000003', ['Dashboard', 'Schedule', 'Students', 'Rankings', 'Profile']],
];
for (const [role, phone, tabs] of roles) {
  test(`shots ${role}`, async ({ page }) => {
    const warns: string[] = []; page.on('console', (m) => { if (/cannot be a descendant|validateDOMNesting/.test(m.text())) warns.push(m.text()); });
    await login(page, phone);
    await page.screenshot({ path: `${OUT}/${role}-landing.png`, fullPage: true });
    for (const t of tabs) {
      const tab = page.getByRole('tab', { name: t, exact: true });
      if (await tab.count()) { await tab.last().click(); await page.waitForTimeout(1800); await page.screenshot({ path: `${OUT}/${role}-${t.toLowerCase()}.png`, fullPage: true }); expect(await page.locator('[role=button] [role=button], button button').count(), `nested buttons on ${role}/${t}`).toBe(0); }
    }
    expect(warns).toEqual([]);
  });
}
