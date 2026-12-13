import { expect, test } from '@playwright/test';
import { call, cleanupAll, fresh, mobilePage, track, type Fresh } from './p2';

test.afterAll(cleanupAll);
const NAMES1 = ['Asha', 'Bina', 'Chitra', 'Divya', 'Esha']; const NAMES2 = ['Fiza', 'Gita', 'Hema', 'Indu', 'Jaya', 'Kavya'];
/** Volleyball friendly, 6-a-side, me + guests (no other accounts needed), PRIVATE, self-scored. */
async function mkVb(u: Fresh, o: { mode: 'QUICK' | 'DETAILED'; setsToWin: 1 | 2; points: 15 | 25; libero: boolean }) {
  const g = (sideNo: number, role: string, guestName: string) => ({ sideNo, role, guestName });
  const players = [...NAMES1.map((n) => g(1, 'STARTER', `${n}${u.last.slice(2, 4)}`)), g(1, 'BENCH', `Bench${u.last.slice(2, 4)}`), ...(o.libero ? [g(1, 'LIBERO', `Libby${u.last.slice(2, 4)}`)] : []), ...NAMES2.map((n) => g(2, 'STARTER', `${n}${u.last.slice(2, 4)}`))];
  const m = await call(u.t, 'POST', '/matches', { sportCode: 'VOLLEYBALL', funCommentary: true, myPlayerId: u.playerId, visibility: 'PRIVATE', scoringMode: o.mode, teamNames: { side1: 'Spikers', side2: 'Blockers' },
    volleyball: { teamSize: 6, mode: 'ROTATION', setsToWin: o.setsToWin, pointsPerSet: o.points, decidingSetPoints: 15, liberoEnabled: o.libero }, players });
  track(m.id, u.t); return m;
}
const live = (u: Fresh, id: string) => call(u.t, 'GET', `/matches/${id}/live`);

test('VJ Quick: score to the end of a set; live card shows sets and points', async ({ browser }) => {
  const u = await fresh('Jva'); const m = await mkVb(u, { mode: 'QUICK', setsToWin: 1, points: 15, libero: false });
  await call(u.t, 'POST', `/matches/${m.id}/start`);
  const p = await mobilePage(browser, u.t, `/match/${m.id}/score`);
  await expect(p.getByTestId('quick-pad')).toBeVisible({ timeout: 15000 }); await expect(p.getByTestId('score-header')).toContainText('Spikers');
  await p.getByTestId('quick-1').click(); await expect(p.getByTestId('score-1')).toHaveText('1', { timeout: 8000 });
  await p.getByTestId('quick-2').click(); await expect(p.getByTestId('score-2')).toHaveText('1', { timeout: 8000 });
  await p.getByTestId('timeout-1').click(); await expect(p.getByTestId('timeout-1')).toContainText('1/2', { timeout: 8000 });
  const card = await mobilePage(browser, u.t, '/match/mine'); await expect(card.getByTestId('match-card').first()).toContainText('Spikers', { timeout: 15000 }); await expect(card.getByTestId('match-card').first()).toContainText('SETS');
  for (let i = 0; i < 14; i++) await call(u.t, 'POST', `/matches/${m.id}/rallies`, { pointWinnerSide: 1 });
  const l = await live(u, m.id); expect(l.matchOver).toBe(true); expect(l.gamesWon.side1).toBe(1); expect(l.games[0]).toMatchObject({ side1: 15, side2: 1 });
});

test('VJ Detailed: dig, set, kill chain, a timeout and a libero swap through the pad', async ({ browser }) => {
  const u = await fresh('Jvb'); const m = await mkVb(u, { mode: 'DETAILED', setsToWin: 2, points: 25, libero: true });
  await call(u.t, 'POST', `/matches/${m.id}/start`); const mm = await call(u.t, 'GET', `/matches/${m.id}`); const l0 = await live(u, m.id);
  const nm = (n: number) => mm.slots.find((s: any) => s.slotNo === n).displayName as string; const vb = l0.volleyball;
  const atPos = (pos: number) => nm(vb.side1.rotation.find((r: any) => r.position === pos).slotNo);
  const p = await mobilePage(browser, u.t, `/match/${m.id}/score`); await expect(p.getByTestId('vb-detailed')).toBeVisible({ timeout: 15000 });
  const pick = async (name: string) => p.getByLabel(name, { exact: true }).first().click();
  await p.getByTestId('touch-DIG').click(); await pick(atPos(5)); await expect(p.getByTestId('chain')).toContainText(atPos(5), { timeout: 8000 });
  await p.getByTestId('touch-SET').click(); await pick(atPos(3)); await expect(p.getByTestId('chain')).toContainText('→', { timeout: 8000 });
  await p.getByTestId('vb-KILL').click(); await pick(atPos(4)); await p.getByTestId('vb-record').click(); await expect(p.getByTestId('score-1')).toHaveText('1', { timeout: 8000 });
  const r = (await live(u, m.id)).lastRally; expect(JSON.stringify(r)).toContain('KILL');
  await p.getByTestId('timeout-2').click(); await expect(p.getByTestId('timeout-2')).toContainText('1/2', { timeout: 8000 });
  await p.getByTestId('open-sub').click(); await p.getByText('Libero swap', { exact: true }).click();
  await p.getByTestId('sub-out').getByLabel(atPos(5), { exact: true }).click(); await p.getByTestId('sub-in').getByRole('button').first().click(); await p.getByTestId('sub-confirm').click();
  await expect.poll(async () => (await live(u, m.id)).volleyball.side1.liberoOnCourt, { timeout: 8000 }).not.toBeNull();
  await p.screenshot({ path: 'shots/after/vb-detailed-pad.png' });
});
