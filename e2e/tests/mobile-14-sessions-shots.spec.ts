import { expect, test, type Page } from '@playwright/test';
import { API } from '../playwright.config';
import { tokensFor } from './helpers';

/** Play sessions against the real API with the seed:phase2 demo session 'Sunday Smash Session' (creator Sneha 9000000001). Read-only. */
const OUT = process.env.SHOTS_DIR ?? 'shots/after';
type Tk = { accessToken: string; refreshToken: string };
const get = async (tk: Tk, path: string) => { const r = await fetch(`${API}${path}`, { headers: { authorization: `Bearer ${tk.accessToken}` } }); expect(r.ok, path).toBe(true); return r.json(); };
async function openAs(page: Page, tk: Tk, path: string) { await page.addInitScript((t) => localStorage.setItem('kv.tokens', JSON.stringify(t)), tk); await page.goto(path); await page.waitForTimeout(2500); }

test('p2 sessions: creator view', async ({ page }) => {
  const tk = await tokensFor('9000000001');
  const s = (await get(tk, '/sessions')).find((x: { name: string }) => /Sunday Smash/.test(x.name)); expect(s).toBeTruthy();
  await openAs(page, tk, '/home'); await page.getByRole('tab', { name: 'Play', exact: true }).last().click(); await expect(page.getByTestId('play-session')).toBeVisible();
  await page.screenshot({ path: `${OUT}/p2-session-play-tab.png`, fullPage: true });
  await page.goto('/play-session/new'); await page.getByTestId('session-name').fill('Evening ladder'); await page.screenshot({ path: `${OUT}/p2-session-new.png`, fullPage: true });
  await page.goto(`/play-session/${s.id}`); await expect(page.getByTestId('member-row').first()).toBeVisible(); await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/p2-session-screen.png`, fullPage: true });
  await page.getByTestId('add-match').click(); await page.getByRole('radio', { name: /A friend scores/ }).or(page.getByText(/A friend scores/)).first().click(); await expect(page.getByTestId('session-scorers')).toBeVisible();
  await page.screenshot({ path: `${OUT}/p2-session-add-match.png`, fullPage: true });
});

test('p2 sessions: follower and handover', async ({ page }) => {
  const f = await tokensFor('9400000105');
  const mine = await get(f, '/follows'); const target = mine.find((x: { targetType: string }) => x.targetType === 'SESSION');
  if (target) { await openAs(page, f, `/play-session/${target.targetId}`); await expect(page.getByTestId('member-row').first()).toBeVisible(); await page.screenshot({ path: `${OUT}/p2-session-follower.png`, fullPage: true }); }
  const sc = await tokensFor('9000000008'); const live = (await get(sc, '/matches?status=LIVE&limit=20')).items.find((x: { me?: { canScore?: boolean } }) => x.me?.canScore);
  await openAs(page, sc, `/match/${live.id}/score`); await expect(page.getByTestId('handover')).toBeVisible(); await page.getByTestId('handover').click(); await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/p2-session-handover.png`, fullPage: true });
});
