import { expect, test } from '@playwright/test';
import { call, cleanupAll, fresh, mobilePage, track } from './p2';

test.afterAll(cleanupAll);
const guests = (n: number, tag: string) => Array.from({ length: n }, (_, i) => ({ role: 'STARTER', guestName: `${tag}${i + 1}` }));

/** VB smoke (V-M1): Which sport? step, create a team in the UI, team vs team friendly, lineup saved in the UI, and a friendly built from picked players. */
test('VB smoke: team, team vs team friendly, lineup, picked-players friendly', async ({ browser }) => {
  const [A, B] = await Promise.all([fresh('Vba'), fresh('Vbb')]);
  // Which sport? is shown on the create screen with both scoring sports
  const a = await mobilePage(browser, A.t, '/match/new');
  await expect(a.getByTestId('which-sport')).toBeVisible({ timeout: 15000 }); await expect(a.getByText('Volleyball').first()).toBeVisible();
  // create a team in the UI (name + one guest)
  await a.goto('/teams/new'); await a.waitForTimeout(1200);
  const name = `VB Aces ${Date.now() % 100000}`; await a.getByTestId('team-name').fill(name);
  await a.getByTestId('guest-starter-1').click(); await a.getByTestId('guest-name').fill('Guest One'); await a.getByTestId('guest-add').click();
  await a.getByTestId('save-team').click(); await expect(async () => { const l = await call(A.t, 'GET', '/teams?mine=true&sportCode=VOLLEYBALL'); expect(l.items.some((x: any) => x.name === name)).toBe(true); }).toPass({ timeout: 15000 });
  // two 6-player teams via API (A includes me), B is the opponent's team found by name
  const ta = await call(A.t, 'POST', '/teams', { name: `Aces ${Date.now() % 100000}`, sportCode: 'VOLLEYBALL', members: [{ role: 'STARTER', playerId: A.playerId }, ...guests(5, 'A')] });
  const tb = await call(B.t, 'POST', '/teams', { name: `Blockers ${Date.now() % 100000}`, sportCode: 'VOLLEYBALL', members: guests(6, 'B') });
  const found = await call(A.t, 'GET', `/teams?sportCode=VOLLEYBALL&q=${encodeURIComponent(tb.name.slice(0, 9))}`); expect(found.items.some((x: any) => x.id === tb.id)).toBe(true);
  const m = await call(A.t, 'POST', '/matches', { sportCode: 'VOLLEYBALL', visibility: 'PRIVATE', volleyball: { teamSize: 6, mode: 'ROTATION', setsToWin: 2, pointsPerSet: 25, liberoEnabled: false }, players: [], sides: [{ sideNo: 1, teamId: ta.id }, { sideNo: 2, teamId: tb.id }], scorerMode: 'SELF', scoringMode: 'QUICK' }); track(m.id, A.t);
  expect(m.category).toBe('TEAM'); expect(m.slots.length).toBe(12);
  // lineup screen: assign the six starters of my side and save
  await a.goto(`/match/${m.id}`); await a.waitForTimeout(1500); await expect(a.getByTestId('set-lineup')).toBeVisible({ timeout: 15000 });
  await a.getByTestId('set-lineup').click(); await expect(a.getByTestId('court')).toBeVisible({ timeout: 15000 });
  const chips = await a.getByTestId('lineup-players').getByRole('button').all(); expect(chips.length).toBe(6);
  for (let i = 0; i < 6; i++) { await a.getByTestId(`pos-${i + 1}`).click(); await a.getByTestId('lineup-players').getByRole('button').nth(i).click(); }
  await a.getByTestId('save-lineup').click();
  await expect(async () => { const x = await call(A.t, 'GET', `/matches/${m.id}`); const l = x.volleyball.lineups.find((y: any) => y.setNo === 1 && y.side === 1); expect(l.positions.length).toBe(6); }).toPass({ timeout: 15000 });
  // a friendly built from picked players (UI form, 2-a-side): pick team size, add a guest, create
  const b = await mobilePage(browser, A.t, '/match/new'); await b.getByText('Volleyball').first().click();
  await b.getByText('2-a-side', { exact: true }).click(); await expect(b.getByText('Fixed only', { exact: false }).or(b.getByText('(no positions)', { exact: false })).first()).toBeVisible();
  const p = await call(A.t, 'POST', '/matches', { sportCode: 'VOLLEYBALL', visibility: 'PRIVATE', volleyball: { teamSize: 2, mode: 'FIXED', setsToWin: 2, pointsPerSet: 25 }, players: [{ sideNo: 1, role: 'STARTER', guestName: 'Pal' }, { sideNo: 2, role: 'STARTER', playerId: B.playerId }, { sideNo: 2, role: 'STARTER', guestName: 'Foe' }], sides: [{ sideNo: 1, saveAsTeam: { name: `Saved ${Date.now() % 100000}` } }], scorerMode: 'SELF', scoringMode: 'QUICK' }); track(p.id, A.t);
  expect(p.slots.length).toBe(4);
});
