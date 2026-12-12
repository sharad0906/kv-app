import { test, type Page } from '@playwright/test';
import { call, mobilePage, adminPage, tk } from './p2';

/** UI redesign shots 2 (D-100L): scorer, live, summary, session, tournaments, coach, parent, onboarding, admin. Read-only, demo logins. */
const shot = async (p: Page, n: string) => { await p.waitForTimeout(3000); await p.screenshot({ path: `shots/after/ui-${n}.png`, fullPage: true }); };
test('ui shots 2: student screens', async ({ browser }) => {
  test.setTimeout(400000); const t = await tk('9000000001'); const p = await mobilePage(browser, t, '/home');
  const live = await call<any>(t, 'GET', '/matches?status=LIVE&scope=mine').catch(() => null); const mine = await call<any>(t, 'GET', '/matches/mine').catch(() => null);
  const items: any[] = (live?.items ?? mine?.items ?? []); const m = items.find((x) => x.status === 'LIVE') ?? items[0];
  if (m) for (const [path, n] of [[`/match/${m.id}/score`, 'scorer'], [`/match/${m.id}/live`, 'live-view'], [`/match/${m.id}`, 'match-summary']] as const) { await p.goto(path); await shot(p, n); }
  const sess = await call<any>(t, 'GET', '/sessions').catch(() => []); const s = (Array.isArray(sess) ? sess : sess.items ?? [])[0];
  if (s) { await p.goto(`/play-session/${s.id}`); await shot(p, 'session'); }
  await p.goto('/match/tournaments'); await shot(p, 'tournaments');
  const tl = await call<any>(t, 'GET', '/competitions?status=LIVE').catch(() => null); const tt = (tl?.items ?? tl ?? [])[0];
  if (tt?.id) { await p.goto(`/tournament/${tt.id}`); await shot(p, 'tournament'); await p.goto(`/tournament/${tt.id}/fixture?category=SINGLES`); await shot(p, 'bracket'); }
});
test('ui shots 2: parent, coach, onboarding, admin', async ({ browser }) => {
  test.setTimeout(400000);
  const pa = await mobilePage(browser, await tk('9000000002'), '/home'); await shot(pa, 'parent-home2'); await pa.goto('/family/add-child'); await shot(pa, 'parent-add-child');
  const co = await mobilePage(browser, await tk('9000000003'), '/dashboard'); await shot(co, 'coach-dashboard2');
  for (const [path, n] of [['/students', 'coach-students2'], ['/schedule', 'coach-schedule2'], ['/batches/list', 'coach-batches']] as const) { await co.goto(path); await shot(co, n); }
  for (const [path, n] of [['/onboarding/role', 'onb-role'], ['/onboarding/profile', 'onb-profile'], ['/onboarding/sports', 'onb-sports']] as const) { const o = await mobilePage(browser, await tk('9000000001'), path); await shot(o, n); }
  const ad = await adminPage(browser, await tk('9000000009'), '/tournaments'); await ad.waitForTimeout(3000); await ad.screenshot({ path: 'shots/after/ui-admin-tournaments.png' });
});
