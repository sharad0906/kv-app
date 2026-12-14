import { expect, test, type Page } from '@playwright/test';
import { mobilePage, tk } from './p2';

/** Rendered-screen guard: no UPPER_SNAKE sport code (or any all-caps token) in visible text on Home, Play, Profile or Rankings. */
const CAPS = /\b[A-Z]{3,}(_[A-Z]+)*\b/g;
const ALLOWED = new Set(['LIVE', 'OTP', 'UPI', 'KYC', 'INR', 'GST', 'PDF', 'FAQ', 'PLAYER', 'GAMES', 'POINTS', 'SETS', 'MVP']); // + score-table column labels // product words, never a sport
async function caps(p: Page): Promise<string[]> { const txt = await p.locator('body').innerText(); return [...new Set((txt.match(CAPS) ?? []).filter((w) => !ALLOWED.has(w)))]; }

for (const phone of ['9000000001', '9000000004', '9000000010', '9000000003']) {
  test(`no sport codes in visible text: ${phone}`, async ({ browser }) => {
    const t = await tk(phone); const p = await mobilePage(browser, t, '/home'); const bad: string[] = [];
    const scan = async (where: string) => { for (const w of await caps(p)) bad.push(`${where}: ${w}`); };
    await scan('home');
    for (const v of ['Training', 'Playing']) { if (await p.getByText(v, { exact: true }).count()) { await p.getByText(v, { exact: true }).first().click(); await p.waitForTimeout(1000); await scan(`home/${v}`); } }
    for (const tab of ['Play', 'Rankings', 'Profile']) {
      const el = p.getByRole('tab', { name: new RegExp(`^${tab}$`) }); if (!(await el.count())) continue;
      await el.first().click(); await p.waitForTimeout(1500); await scan(tab);
      if (tab === 'Rankings') for (const sub of ['Coaches', 'Progress', 'Players', 'Academies']) { const b = p.getByRole('tab', { name: sub }).or(p.getByText(sub, { exact: true })).first(); if (await b.count()) { await b.click().catch(() => null); await p.waitForTimeout(1000); await scan(`Rankings/${sub}`); } }
    }
    expect(bad, bad.join(' | ')).toEqual([]);
  });
}
