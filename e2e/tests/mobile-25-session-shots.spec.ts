import { expect, test } from '@playwright/test';
import { call, mobilePage, tk } from './p2';

/** Read-only shots as the demo login 9000000001: session screens and Home (Live now must hold no test names). */
test('p2 session and home shots as 9000000001', async ({ browser }) => {
  const t = await tk('9000000001'); const sessions: any[] = await call(t, 'GET', '/sessions');
  const s = sessions.find((x) => x.name === 'Sunday Smash Session') ?? sessions[0];
  const p = await mobilePage(browser, t, `/play-session/${s.id}`); await expect(p.getByText(s.name).first()).toBeVisible({ timeout: 15000 });
  await p.screenshot({ path: 'shots/after/p2-session-demo.png', fullPage: true });
  await p.getByTestId('add-match').click().catch(() => null); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/after/p2-session-add-match-demo.png', fullPage: true });
  const h = await mobilePage(browser, t, '/home'); await h.getByText('Playing', { exact: true }).click().catch(() => null); await h.waitForTimeout(1500);
  const strip = h.getByTestId('live-strip'); if (await strip.count()) { const txt = await strip.first().innerText(); expect(txt).not.toMatch(/\bJ[a-z]{3,8} Z\.|Zq/); }
  await h.screenshot({ path: 'shots/after/p2-home-live.png' });
});
