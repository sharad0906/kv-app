import { test, expect, type Page } from '@playwright/test';
import { tk, MOBILE_URL } from './p2';

/** Rendered-screen guard (D-100L): no visible word is broken across lines, at 360 and 390 px. */
async function split(p: Page): Promise<string[]> {
  return p.evaluate(() => {
    const out = new Set<string>(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const el = n.parentElement; if (!el || el.closest('[inert]') || !(el as HTMLElement).offsetParent) continue;
      const txt = n.textContent ?? ''; const re = /\S+/g; let m: RegExpExecArray | null;
      while ((m = re.exec(txt))) { if (m[0].length < 4) continue; const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        const rects = [...r.getClientRects()].filter((x) => x.width > 0); if (rects.length > 1 && Math.abs(rects[0].top - rects[rects.length - 1].top) > 4) out.add(m[0]); }
    }
    return [...out];
  });
}
for (const width of [360, 390]) {
  test(`no word split across lines at ${width}px`, async ({ browser }) => {
    test.setTimeout(240000); const t = await tk('9000000001');
    const ctx = await browser.newContext({ baseURL: MOBILE_URL, viewport: { width, height: 844 } }); await ctx.addInitScript((x) => localStorage.setItem('kv.tokens', JSON.stringify(x)), t);
    const p = await ctx.newPage(); await p.goto('/home'); await p.waitForTimeout(2500); const bad: string[] = [];
    for (const [n, act] of [['home', async () => undefined], ['Play', () => p.getByRole('tab', { name: /^Play$/ }).last().click()], ['Discover', () => p.getByRole('tab', { name: /^Discover$/ }).last().click()], ['Rankings', () => p.getByRole('tab', { name: /^Rankings$/ }).last().click()], ['Profile', () => p.getByRole('tab', { name: /^Profile$/ }).last().click()]] as const) {
      await act(); await p.waitForTimeout(1800); for (const w of await split(p)) bad.push(`${n}: ${w}`);
    }
    expect(bad).toEqual([]);
  });
}

test('split-word detector works', async ({ page }) => {
  await page.setContent('<div style="width:40px;word-break:break-all">Attendance okay</div>');
  expect(await split(page)).toContain('Attendance');
});
