import { expect, test, type Page } from '@playwright/test';
import { tokensFor } from './helpers';

/** D-91 personas against the real API: student only 9000000004, player only 9000000010, both 9000000001. */
const OUT = process.env.SHOTS_DIR ?? 'shots/after';
const people: [string, string][] = [['student', '9000000004'], ['player', '9000000010'], ['both', '9000000001']];
async function tab(page: Page, name: string) { await page.getByRole('tab', { name, exact: true }).last().click(); await page.waitForTimeout(2200); }

for (const [who, phone] of people) {
  test(`persona ${who}`, async ({ page }) => {
    const tk = await tokensFor(phone);
    await page.addInitScript((t) => localStorage.setItem('kv.tokens', JSON.stringify(t)), tk);
    await page.goto('/home'); await page.waitForTimeout(3000);
    await page.screenshot({ path: `${OUT}/p2-persona-${who}-home.png`, fullPage: true });
    if (who === 'both') {
      await page.getByRole('radio', { name: 'Playing' }).or(page.getByText('Playing', { exact: true })).first().click(); await page.waitForTimeout(1800);
      await page.screenshot({ path: `${OUT}/p2-persona-both-home-playing.png`, fullPage: true });
    }
    await tab(page, 'Profile'); await page.screenshot({ path: `${OUT}/p2-persona-${who}-profile.png`, fullPage: true });
    await tab(page, 'Rankings');
    await page.getByText(who === 'student' ? 'Progress' : 'Players', { exact: true }).first().click(); await page.waitForTimeout(2000);
    await page.screenshot({ path: `${OUT}/p2-persona-${who}-rankings.png`, fullPage: true });
    expect(true).toBe(true);
  });
}
