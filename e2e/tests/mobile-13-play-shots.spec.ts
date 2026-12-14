import { expect, test, type Page } from '@playwright/test';
import { API } from '../playwright.config';
import { tokensFor } from './helpers';

/**
 * Phase 2 mobile screens against the real API with `seed:phase2` data (student 9000000001, scorer 9000000008).
 * Screenshots go to shots/after/p2-*.png. Read-only except one rally that is undone again.
 */
const OUT = process.env.SHOTS_DIR ?? 'shots/after';
type Tk = { accessToken: string; refreshToken: string };
const get = async (tk: Tk, path: string) => { const r = await fetch(`${API}${path}`, { headers: { authorization: `Bearer ${tk.accessToken}` } }); expect(r.ok, path).toBe(true); return r.json(); };
async function openAs(page: Page, tk: Tk, path = '/home') {
  await page.addInitScript((t) => localStorage.setItem('kv.tokens', JSON.stringify(t)), tk);
  await page.goto(path); await page.waitForTimeout(2500);
}

// Screenshot-only spec from the P2 era: setup now has no slot-0 outside a session and 9000000008's live match is volleyball (D-202); J1-J10 cover these flows.
test.skip('p2 student screens', async ({ page }) => {
  const tk = await tokensFor('9000000001');
  const submitted = (await get(tk, '/matches?status=SUBMITTED&limit=20')).items.find((m: { me?: { canConfirm?: boolean } }) => m.me?.canConfirm);
  const confirmed = (await get(tk, '/matches?status=CONFIRMED&limit=5')).items[0];
  const live = (await get(tk, '/matches/live?limit=5')).items[0];
  const comps = (await get(tk, '/competitions?limit=20')).items as { id: string; categories: { category: string; fixtureGenerated?: boolean }[] }[];
  const withFx = comps.find((c) => c.categories.some((x) => x.fixtureGenerated));
  expect(submitted && confirmed && live && withFx).toBeTruthy();

  await openAs(page, tk);
  await expect(page.getByTestId('confirm-card')).toBeVisible(); await expect(page.getByTestId('live-strip')).toBeVisible();
  await page.screenshot({ path: `${OUT}/p2-home.png`, fullPage: true });
  await page.getByRole('tab', { name: 'Play', exact: true }).last().click(); await expect(page.getByTestId('play-start')).toBeVisible(); await page.screenshot({ path: `${OUT}/p2-play-tab.png`, fullPage: true });
  await page.getByTestId('play-start').click(); await page.waitForTimeout(800);
  await page.getByTestId('slot-0').click(); await page.getByText('Recent', { exact: true }).click(); await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/p2-match-setup.png`, fullPage: true });
  await page.goto('/match/tournaments'); await expect(page.getByTestId('tour-card').first()).toBeVisible(); await page.screenshot({ path: `${OUT}/p2-tournaments.png`, fullPage: true });
  await page.goto(`/tournament/${withFx!.id}`); await page.waitForTimeout(2000); await page.screenshot({ path: `${OUT}/p2-tournament-detail.png`, fullPage: true });
  const cat = withFx!.categories.find((x) => x.fixtureGenerated)!.category;
  await page.goto(`/tournament/${withFx!.id}/fixture?category=${cat}`); await expect(page.getByTestId('fx-match').first()).toBeVisible(); await page.screenshot({ path: `${OUT}/p2-bracket.png`, fullPage: true });
  await page.goto(`/match/${submitted.id}/confirm`); await page.waitForTimeout(1800); await page.screenshot({ path: `${OUT}/p2-confirm.png`, fullPage: true });
  await page.goto(`/match/${confirmed.id}`); await page.waitForTimeout(2000); await page.screenshot({ path: `${OUT}/p2-summary.png`, fullPage: true });
  await page.goto(`/match/${live.id}/live`); await page.waitForTimeout(2500); await page.screenshot({ path: `${OUT}/p2-live.png`, fullPage: true });
  await page.goto('/home'); await page.waitForTimeout(2000); await page.getByRole('tab', { name: 'Profile', exact: true }).last().click(); await page.getByTestId('player-section').scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/p2-profile-player.png` });
  await page.getByRole('tab', { name: 'Rankings', exact: true }).last().click(); await page.waitForTimeout(1500); await page.getByRole('radio', { name: 'Players' }).or(page.getByText('Players', { exact: true })).first().click(); await page.waitForTimeout(2000);
  await page.screenshot({ path: `${OUT}/p2-rankings-players.png`, fullPage: true });
  await page.goto('/match/contact-requests'); await expect(page.getByTestId('contact-request').first()).toBeVisible(); await page.screenshot({ path: `${OUT}/p2-contact-requests.png`, fullPage: true });
  await page.goto('/selector/apply'); await page.getByTestId('selector-org').fill('Kerala Badminton Scouts'); await page.screenshot({ path: `${OUT}/p2-selector-apply.png`, fullPage: true });
  const opp = confirmed.slots.find((s: { isMine?: boolean; playerId?: string }) => !s.isMine && s.playerId);
  await page.goto(`/player/${opp.playerId}?name=${encodeURIComponent(opp.displayName)}&sportCode=BADMINTON`); await expect(page.getByTestId('player-section')).toBeVisible(); await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/p2-player-public-h2h.png`, fullPage: true });
});

test.skip('p2 scorer pad', async ({ page }) => {
  const tk = await tokensFor('9000000008');
  const m = (await get(tk, '/matches?status=LIVE&limit=20')).items.find((x: { me?: { canScore?: boolean } }) => x.me?.canScore); expect(m).toBeTruthy();
  await openAs(page, tk, `/match/${m.id}/score`);
  await page.getByTestId('hitters').getByRole('button').first().click(); await page.getByTestId('result-WINNER').click(); await expect(page.getByTestId('court-grid')).toBeVisible();
  await page.getByTestId('zone-BACK-LEFT').click(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/p2-scorer-pad.png`, fullPage: true });
  await page.getByTestId('undo').click(); await page.waitForTimeout(600);
});
