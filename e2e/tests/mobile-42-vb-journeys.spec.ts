import { expect, test } from '@playwright/test';
import { call, cleanupAll, fresh, mobilePage, track, trackSession } from './p2';
import { freshCoach, tokensFor } from './helpers';

test.afterAll(cleanupAll);
/* VJ1 Quick team vs team, VJ2 friendly from picked players, VJ3 Detailed rotation+libero: mobile-40/31 specs.
   VJ6 dispute, VJ-confirm/awards: mobile-41. This file: VJ4 session, VJ5 tournament pools -> KO, VJ7 rankings + profile. */
const guests = (n: number, tag: string) => Array.from({ length: n }, (_, i) => ({ role: 'STARTER', guestName: `${tag}${i + 1}` }));
const vbBody = { teamSize: 6, mode: 'ROTATION', setsToWin: 2, pointsPerSet: 25, liberoEnabled: false };

test('VJ4 session queues a volleyball team match with guests', async ({ browser }) => {
  const C = await fresh('Vsa'); const M = await fresh('Vsb');
  const s = await call(C.t, 'POST', '/sessions', { name: `VJ4 ${Date.now() % 100000}`, sportCode: 'VOLLEYBALL' }); trackSession(s.id, C.t);
  await call(C.t, 'POST', `/sessions/${s.id}/members`, { userId: M.userId, role: 'MEMBER' }); await call(M.t, 'PATCH', `/sessions/${s.id}/members/${M.userId}`, { accept: true });
  const ta = await call(C.t, 'POST', '/teams', { name: `Reds ${Date.now() % 100000}`, sportCode: 'VOLLEYBALL', members: guests(6, 'R') }); const tb = await call(C.t, 'POST', '/teams', { name: `Blues ${Date.now() % 100000}`, sportCode: 'VOLLEYBALL', members: guests(6, 'B') });
  const m = await call(C.t, 'POST', `/sessions/${s.id}/matches`, { sportCode: 'VOLLEYBALL', visibility: 'PRIVATE', volleyball: vbBody, players: [], sides: [{ sideNo: 1, teamId: ta.id }, { sideNo: 2, teamId: tb.id }] });
  track(m.id, C.t); expect(m.category).toBe('TEAM');
  const p = await mobilePage(browser, C.t, `/play-session/${s.id}`); await expect(p.getByText(/Reds/).first()).toBeVisible({ timeout: 15000 });
});

test('VJ5 tournament: join with a saved team in the UI; seeded league shows pool tables, bracket and awards', async ({ browser }) => {
  const org = { t: await tokensFor((await freshCoach()).phone) }; const cap = await fresh('Vtc'); const mates = await Promise.all([1, 2, 3, 4, 5].map((i) => fresh(`Vtm${i}`)));
  const c = await call(org.t, 'POST', '/competitions', { name: `VJ5 Cup ${Date.now() % 100000}`, sportCode: 'VOLLEYBALL', categories: [{ category: 'TEAM', fixtureType: 'POOLS_KO', format: 'BEST_OF_3', pointsPerGame: 21, deuce: true, maxEntries: 4, poolCount: 2, advancePerPool: 1, volleyball: { setsToWin: 2, pointsPerSet: 25, liberoEnabled: false } }] });
  await call(org.t, 'PATCH', `/competitions/${c.id}`, { status: 'ENTRIES_OPEN' });
  await call(cap.t, 'POST', '/teams', { name: `VJ5 Team ${Date.now() % 10000}`, sportCode: 'VOLLEYBALL', members: [cap, ...mates].map((u) => ({ role: 'STARTER', playerId: u.playerId })) });
  const p = await mobilePage(browser, cap.t, `/tournament/${c.id}`); await expect(p.getByTestId('join-TEAM')).toBeVisible({ timeout: 15000 }); await p.getByTestId('join-TEAM').click();
  await p.getByText('Choose a team', { exact: true }).first().click(); await p.getByTestId('team-result').first().click(); await p.getByTestId('confirm-join').click();
  await expect.poll(async () => (await call(org.t, 'GET', `/competitions/${c.id}/entries`)).length, { timeout: 15000 }).toBe(1);
  await expect(p.getByTestId('team-roster').first()).toContainText(mates[0].first, { timeout: 15000 });
  const done = (await call(cap.t, 'GET', '/competitions?sportCode=VOLLEYBALL&status=COMPLETED')).items[0]; expect(done).toBeTruthy();
  const f = await mobilePage(browser, cap.t, `/tournament/${done.id}/fixture?category=TEAM`); await expect(f.getByTestId('rr-table').first()).toBeVisible({ timeout: 15000 });
  await expect(f.getByText('Pts').first()).toBeVisible(); await expect(f.getByText('Sets').first()).toBeVisible(); await expect(f.getByTestId('bracket')).toBeVisible();
  const d = await mobilePage(browser, cap.t, `/tournament/${done.id}`); await expect(d.getByTestId('tour-awards')).toBeVisible({ timeout: 15000 });
});

test('VJ7 Volleyball on Rankings and Profile', async ({ browser }) => {
  const a = await fresh('Vra'); const b = await fresh('Vrb');
  const m = await call(a.t, 'POST', '/matches', { sportCode: 'VOLLEYBALL', myPlayerId: a.playerId, visibility: 'PRIVATE', scoringMode: 'DETAILED', teamNames: { side1: 'Aces', side2: 'Wall' }, volleyball: { teamSize: 1, mode: 'FIXED', setsToWin: 1, pointsPerSet: 15, decidingSetPoints: 15, liberoEnabled: false }, players: [{ sideNo: 2, role: 'STARTER', playerId: b.playerId }] });
  track(m.id, a.t); const r = await p0(); expect(r).toBeTruthy();
  async function p0() { const page = await mobilePage(browser, a.t, '/rankings'); await expect(page.getByText('Volleyball').first()).toBeVisible({ timeout: 15000 }); const q = await mobilePage(browser, a.t, '/profile'); await expect(q.getByText('Volleyball').first()).toBeVisible({ timeout: 15000 }); return true; }
});
