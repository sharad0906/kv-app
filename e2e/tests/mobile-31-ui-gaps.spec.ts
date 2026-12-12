import { expect, test, type Browser, type Page } from '@playwright/test';
import { call, tk, MOBILE_URL, ADMIN_URL } from './p2';

/**
 * UI gaps after D-100L (FE-107): coach students / schedule / batches, admin console, tournament bracket.
 * Read-only on demo logins. SHOTS=before|after picks the file prefix in shots/ui-gaps/ (default after).
 */
const PHASE = process.env.SHOTS ?? 'after';
const DIR = 'shots/ui-gaps';
const snap = async (p: Page, n: string, full = true) => { await p.waitForTimeout(2500); await p.screenshot({ path: `${DIR}/${PHASE}-${n}.png`, fullPage: full }); };
async function mobileAt(browser: Browser, phone: string, path: string, width = 375, height = 812) {
  const t = await tk(phone); const ctx = await browser.newContext({ baseURL: MOBILE_URL, viewport: { width, height } });
  await ctx.addInitScript((x) => localStorage.setItem('kv.tokens', JSON.stringify(x)), t);
  const p = await ctx.newPage(); await p.goto(path); await p.waitForTimeout(1500); return p;
}
async function adminAt(browser: Browser, phone: string, path: string) {
  const t = await tk(phone); const ctx = await browser.newContext({ baseURL: ADMIN_URL, viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript((x) => localStorage.setItem('kv.admin.tokens', JSON.stringify(x)), t);
  const p = await ctx.newPage(); await p.goto(path); await p.waitForTimeout(2000); return p;
}
async function knockout(): Promise<string | undefined> {
  const t = await tk('9000000001');
  for (const s of ['LIVE', 'COMPLETED', 'ENTRIES_CLOSED']) {
    const r = await call<any>(t, 'GET', `/competitions?status=${s}`).catch(() => null);
    for (const c of r?.items ?? r ?? []) if ((c.categories ?? []).some((x: any) => x.fixtureType === 'KNOCKOUT' && x.fixtureGenerated)) return c.id;
  }
  return undefined;
}

test('ui gaps: coach students, schedule, batches at 375', async ({ browser }) => {
  test.setTimeout(240000);
  for (const [path, n] of [['/students', 'coach-students'], ['/schedule', 'coach-schedule'], ['/batches/list', 'coach-batches']] as const) {
    const p = await mobileAt(browser, '9000000003', path, 375, 1100); await snap(p, n); await p.context().close();
  }
});

test('ui gaps: bracket final is on screen at 375 and 1024', async ({ browser }) => {
  test.setTimeout(240000); const id = await knockout(); test.skip(!id, 'no knockout fixture on this DB');
  for (const width of [375, 1024]) {
    const p = await mobileAt(browser, '9000000001', `/tournament/${id}/fixture?category=SINGLES`, width); await snap(p, `bracket-${width}`);
    if (PHASE === 'after') {
      const final = p.getByTestId('fx-final').first(); await expect(final).toBeVisible();
      const b = (await final.boundingBox())!; expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(width);
    }
    await p.context().close();
  }
});

test('ui gaps: admin console at 1440', async ({ browser }) => {
  test.setTimeout(300000);
  const a = await adminAt(browser, '9000000009', '/verification');
  for (const [path, n] of [['/verification', 'verification'], ['/refunds', 'refunds'], ['/sports', 'sports'], ['/moderation', 'moderation'], ['/payouts', 'payouts'], ['/academies', 'academies'], ['/disputes', 'disputes'], ['/selector-approvals', 'selector-approvals']] as const) {
    await a.goto(path); await snap(a, `admin-${n}`);
  }
  await a.goto('/users'); await a.getByLabel('Search by name or phone').fill('Sneha'); await a.getByRole('button', { name: 'Search' }).click(); await snap(a, 'admin-users');
  await a.goto('/tournaments'); await a.waitForTimeout(1500); const tb = a.getByRole('button', { name: /^Tournament / });
  if (await tb.count()) { await tb.first().click(); await a.waitForTimeout(1500); const v = a.getByRole('button', { name: 'View fixture' }); if (await v.count()) await v.first().click(); }
  await snap(a, 'admin-tournaments');
  await a.context().close();
  const ac = await adminAt(browser, '9000000006', '/academies'); await snap(ac, 'admin-academy-owner'); await ac.context().close();
  const s = await adminAt(browser, '9000000007', '/selector');
  await s.getByRole('button', { name: 'Search players' }).click(); await snap(s, 'admin-selector'); await s.context().close();
});

test('owner fixes: Home My matches filter and Profile section bands at 375', async ({ browser }) => {
  test.setTimeout(240000);
  const p = await mobileAt(browser, '9000000001', '/home');
  const pl = p.getByText('Playing', { exact: true }); if (await pl.count()) { await pl.first().click(); await p.waitForTimeout(1500); }
  const mf = p.getByText(/^My matches/).first(); if (await mf.count()) await mf.evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await snap(p, 'home-my-matches');
  if (PHASE === 'after' && (await p.getByTestId('match-filter').count())) expect(await p.getByTestId('match-filter').getByRole('button').evaluateAll((els) => els.filter((e) => getComputedStyle(e).backgroundColor === 'rgb(23, 71, 209)').length)).toBe(1);
  await p.getByRole('tab', { name: /^Profile$/ }).last().click(); await p.waitForTimeout(1500); await p.setViewportSize({ width: 375, height: 2400 }); await snap(p, 'profile-sections');
  if (PHASE === 'after') for (const id of ['training-head', 'playing-head']) if (await p.getByTestId(id).count()) await expect(p.getByTestId(id)).toBeVisible();
  await p.context().close();
});
