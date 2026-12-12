import { expect, test } from '@playwright/test';
import { cleanupAll, trackSession, accept, call, finish, fresh, mkMatch, mobilePage, playPoints, adminPage } from './p2';
import { adminTokens } from './helpers';

test.afterAll(cleanupAll);

test('J2 scored friendly with a nominated scorer and handover', async ({ browser }) => {
  const [SN, AN, AR, RO] = await Promise.all(['Jta', 'Jtb', 'Jtc', 'Jtd'].map((x) => fresh(x))); const sneha = SN.t; const anjali = AN.t; const arjun = AR.t; const rohit = RO.t;
  const ap = AN.playerId;
  const setup = await mobilePage(browser, sneha, '/match/new'); await expect(setup.getByText("We'll score it ourselves")).toBeVisible({ timeout: 15000 }); await setup.getByText('Someone else scores').click(); await expect(setup.getByText('A person who is not playing keeps the score')).toBeVisible();
  const m = await mkMatch(sneha, ap, { scorerMode: 'USER', scorerUserId: AR.userId, scoringMode: 'DETAILED' });
  await accept(anjali, m.id);
  // scorer sees the nomination and accepts in the UI
  const sc = await mobilePage(browser, arjun, `/match/${m.id}`);
  if (await sc.getByTestId('scorer-accept').count()) { await sc.getByTestId('scorer-accept').click(); await sc.waitForTimeout(1200); await sc.goto(`/match/${m.id}`); }
  await expect(sc.getByTestId('hub-primary')).toBeVisible({ timeout: 15000 }); await sc.getByTestId('hub-primary').click();
  await expect(sc.getByTestId('hitters')).toBeVisible({ timeout: 15000 });
  await sc.getByTestId('quick-1').click(); await sc.waitForTimeout(500); await sc.getByTestId('quick-2').click(); await sc.waitForTimeout(500);
  // D-94 order: quick buttons, shot, landing, result last; an out/net pick auto-selects the error result
  const y = async (id: string) => (await sc.getByTestId(id).first().boundingBox())!.y;
  expect(await y('quick-1')).toBeLessThan(await y('shots')); expect(await y('shots')).toBeLessThan(await y('landing')); expect(await y('landing')).toBeLessThan(await y('result-WINNER'));
  await sc.getByTestId('land-OUT_LEFT').click(); await expect(sc.getByTestId('result-UNFORCED_ERROR')).toHaveCSS('border-top-width', '3px'); await expect(sc.getByTestId('result-WINNER')).toBeDisabled();
  await sc.getByTestId('hitters').getByRole('button').first().click(); await sc.getByTestId('result-UNFORCED_ERROR').click(); await sc.waitForTimeout(800);
  await sc.screenshot({ path: 'shots/after/p2-pad-detailed.png' });
  // a player cannot score a user-scored match
  const pl = await mobilePage(browser, sneha, `/match/${m.id}`); await expect(pl.getByTestId('hub-primary')).toHaveCount(0);
  // handover to Rohit mid-match, he accepts, rallies continue from the same score
  await call(arjun, 'POST', `/matches/${m.id}/handover`, { userId: RO.userId }); await call(rohit, 'POST', `/matches/${m.id}/scorer/accept`);
  const live = await playPoints(rohit, m.id, [1, 1]); expect(JSON.stringify(live)).toContain('"side1"');
  const cur = await call(rohit, 'GET', `/matches/${m.id}`); expect(cur.scorer.userId).toBe(RO.userId);
  await playPoints(rohit, m.id, Array(8).fill(1)); await call(rohit, 'POST', `/matches/${m.id}/submit`, {});
  await call(anjali, 'POST', `/matches/${m.id}/confirm`); await call(sneha, 'POST', `/matches/${m.id}/confirm`); expect((await call(sneha, 'GET', `/matches/${m.id}`)).status).toBe('CONFIRMED');
});

test('J4 play session: members, queue, member scorer', async ({ browser }) => {
  const [SN, AR, RO, AN] = await Promise.all(['Jta', 'Jtc', 'Jtd', 'Jtb'].map((x) => fresh(x))); const sneha = SN.t; const arjun = AR.t; const rohit = RO.t; const anjali = AN.t;
  const s = await call(sneha, 'POST', '/sessions', { name: `J4 ${Date.now() % 100000}`, sportCode: 'BADMINTON', visibility: 'PRIVATE' }); trackSession(s.id, sneha);
  await call(sneha, 'POST', `/sessions/${s.id}/members`, { userId: AR.userId }); await call(arjun, 'PATCH', `/sessions/${s.id}/members/${AR.userId}`, { accept: true });
  const q = await call(sneha, 'POST', `/sessions/${s.id}/matches`, { sportCode: 'BADMINTON', category: 'SINGLES', format: 'SINGLE_GAME', pointsPerGame: 11, players: [{ playerId: AN.playerId }], scorerMode: 'USER', scorerUserId: AR.userId });
  await call(sneha, 'PATCH', `/sessions/${s.id}/matches`, { matchIds: [q.id] });
  const ui = await mobilePage(browser, sneha, `/play-session/${s.id}`); await expect(ui.getByText(s.name).first()).toBeVisible({ timeout: 15000 });
  await accept(anjali, q.id).catch(() => null); await call(arjun, 'POST', `/matches/${q.id}/scorer/accept`).catch(() => null);
  await call(arjun, 'POST', `/matches/${q.id}/start`); await playPoints(arjun, q.id, Array(11).fill(2)); await call(arjun, 'POST', `/matches/${q.id}/submit`, {});
  await call(sneha, 'POST', `/matches/${q.id}/confirm`); await call(anjali, 'POST', `/matches/${q.id}/confirm`).catch((e) => console.log('J4 anjali', String(e).slice(0, 200))); expect((await call(sneha, 'GET', `/matches/${q.id}`)).status).toBe('CONFIRMED');
  void rohit;
});

test('J5 dispute then admin resolves', async ({ browser }) => {
  const [SN, AN] = await Promise.all(['Jta', 'Jtb'].map((x) => fresh(x))); const sneha = SN.t; const anjali = AN.t; const admin = await adminTokens();
  const m = await mkMatch(sneha, AN.playerId); await accept(anjali, m.id); await finish(sneha, m.id);
  const a = await mobilePage(browser, anjali, `/match/${m.id}/confirm`);
  await a.getByTestId('dispute').click(); await a.getByTestId('dispute-reason').fill('Score was wrong'); await a.getByRole('button', { name: /submit|send|dispute/i }).last().click(); await a.waitForTimeout(1500);
  expect((await call(sneha, 'GET', `/matches/${m.id}`)).status).toBe('DISPUTED');
  const ad = await adminPage(browser, admin, '/disputes'); await expect(ad.getByText(new RegExp(`${SN.first}|${AN.first}`)).first()).toBeVisible({ timeout: 20000 });
  await call(admin, 'POST', `/matches/${m.id}/resolve`, { action: 'CONFIRM', note: 'ok' });
  expect((await call(sneha, 'GET', `/matches/${m.id}`)).status).toBe('CONFIRMED');
});
