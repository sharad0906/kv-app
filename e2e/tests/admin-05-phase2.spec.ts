import { expect, test } from '@playwright/test';
import { loginAdminVia, tokensFor } from './helpers';

const OUT = process.env.SHOTS_DIR ?? 'shots/after';
test('admin: tournaments, disputes, selector approvals', async ({ page }) => {
  await loginAdminVia(page);
  await page.goto('/tournaments'); await expect(page.getByRole('heading', { name: /Tournaments/ })).toBeVisible();
  await page.getByRole('button', { name: /^Tournament / }).first().click(); await page.waitForTimeout(1500);
  const view = page.getByRole('button', { name: 'View fixture' }).first(); if (await view.count()) { await view.click(); await page.waitForTimeout(1200); }
  await page.screenshot({ path: `${OUT}/p2-admin-tournament.png`, fullPage: true });
  await page.getByRole('button', { name: 'New tournament' }).first().click(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/p2-admin-builder.png`, fullPage: true });
  await page.goto('/disputes'); await expect(page.getByRole('heading', { name: /disputes/i })).toBeVisible(); const d = page.getByRole('button', { name: /^Dispute / }).first();
  if (await d.count()) { await d.click(); await page.waitForTimeout(1200); } await page.screenshot({ path: `${OUT}/p2-admin-disputes.png`, fullPage: true });
  await page.goto('/selector-approvals'); await page.waitForTimeout(1200); await page.getByRole('tab', { name: 'Verified' }).click(); await page.waitForTimeout(800); await page.screenshot({ path: `${OUT}/p2-admin-selector-approvals.png`, fullPage: true });
});

test('selector workspace: search and shortlist', async ({ page }) => {
  const t = await tokensFor('9000000007');
  await page.addInitScript((tk) => localStorage.setItem('kv.admin.tokens', JSON.stringify(tk)), t);
  await page.goto('/verification'); await expect(page).toHaveURL(/\/selector/); await expect(page.getByRole('link', { name: /Verification queue/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Search players' }).click(); await expect(page.getByRole('table', { name: 'Players' })).toBeVisible();
  await expect(page.getByLabel('Contact requests')).toBeVisible();
  await page.screenshot({ path: `${OUT}/p2-admin-selector.png`, fullPage: true });
});
