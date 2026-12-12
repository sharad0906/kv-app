import { test } from '@playwright/test';
import { mobilePage, tk } from './p2';

/** UI redesign shots (D-100L) from the owner's dev server (MOBILE_URL=http://localhost:8081), demo logins, read-only. */
const shot = async (p: import('@playwright/test').Page, n: string) => { await p.waitForTimeout(1200); await p.screenshot({ path: `shots/after/ui-${n}.png`, fullPage: true }); };
const tab = async (p: import('@playwright/test').Page, n: RegExp) => { await p.getByRole('tab', { name: n }).last().click(); await p.waitForTimeout(1200); };

test('ui shots: student 9000000001', async ({ browser }) => {
  test.setTimeout(480000);
  const t = await tk('9000000001'); const p = await mobilePage(browser, t, '/home'); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  await p.getByText('Playing', { exact: true }).first().click().catch(() => null); await shot(p, 'home-playing');
  await p.getByText('Training', { exact: true }).first().click().catch(() => null); await shot(p, 'home-training');
  await tab(p, /^Play$/); await shot(p, 'play');
  await tab(p, /^Discover$/); await shot(p, 'discover');
  await tab(p, /^Rankings$/); await shot(p, 'rankings'); await p.getByRole('tab', { name: 'Players' }).or(p.getByText('Players', { exact: true })).first().click().catch(() => null); await shot(p, 'rankings-players');
  await tab(p, /^Profile$/); await shot(p, 'profile');
  const sess = p.getByRole('tab', { name: /^Sessions$/ }); if (await sess.count()) { await sess.last().click(); await shot(p, 'sessions'); }
  for (const [path, n] of [['/match/new', 'match-new'], ['/play-session/new', 'session-new'], ['/match/live-now', 'live-now'], ['/match/mine', 'my-matches'], ['/notifications', 'notifications']] as const) { await p.goto(path); await p.waitForTimeout(3500); await shot(p, n); }
});

test('ui shots: parent and coach', async ({ browser }) => {
  test.setTimeout(300000);
  const pa = await mobilePage(browser, await tk('9000000002'), '/home'); await pa.reload({ waitUntil: 'networkidle' }); await shot(pa, 'parent-home');
  await tab(pa, /^Profile$/); await shot(pa, 'parent-profile');
  const co = await mobilePage(browser, await tk('9000000003'), '/dashboard'); await co.reload({ waitUntil: 'networkidle' }); await shot(co, 'coach-dashboard');
  for (const n of [/^Schedule$/, /^Students$/, /^Rankings$/, /^Profile$/]) { const x = co.getByRole('tab', { name: n }); if (await x.count()) { await x.last().click(); await shot(co, `coach-${String(n).replace(/[^A-Za-z]/g, '').toLowerCase()}`); } }
});
