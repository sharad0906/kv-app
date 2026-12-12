import { expect, type Browser, type Page } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { API } from '../playwright.config';

/** Journey helpers (D-92): cached tokens (OTP is limited to 3 per 15 min per number), a tiny API client and a page per user. */
export type Tk = { accessToken: string; refreshToken: string };
const FILE = join(__dirname, '..', '.p2-tokens.json');
const load = (): Record<string, Tk> => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {});
const post = (path: string, body: unknown) => fetch(`${API}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

export async function tk(phone: string): Promise<Tk> {
  const cache = load(); const old = cache[phone];
  if (old) { const r = await post('/auth/refresh', { refreshToken: old.refreshToken }); if (r.ok) { const t = (await r.json()) as Tk; cache[phone] = t; writeFileSync(FILE, JSON.stringify(cache)); return t; } }
  await post('/auth/otp', { phone }); const r = await post('/auth/verify', { phone, otp: '123456' }); expect(r.ok, `login ${phone}`).toBe(true);
  const t = (await r.json()) as Tk; cache[phone] = t; writeFileSync(FILE, JSON.stringify(cache)); return t;
}
/** Typed-enough API call; throws with the problem detail so failures are readable. */
export async function call<T = any>(t: Tk, method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(`${API}${path}`, { method, headers: { authorization: `Bearer ${t.accessToken}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text(); if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : null) as T;
}
export const MOBILE_URL = process.env.MOBILE_URL ?? 'http://localhost:4330';
export const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:3100';

/** A signed-in mobile page for one user. */
export async function mobilePage(browser: Browser, t: Tk, path = '/home'): Promise<Page> {
  const ctx = await browser.newContext({ baseURL: MOBILE_URL, viewport: { width: 390, height: 844 } });
  await ctx.addInitScript((x) => localStorage.setItem('kv.tokens', JSON.stringify(x)), t);
  const page = await ctx.newPage(); await page.goto(path); await page.waitForTimeout(1500); return page;
}
export async function adminPage(browser: Browser, t: Tk, path = '/tournaments'): Promise<Page> {
  const ctx = await browser.newContext({ baseURL: ADMIN_URL, viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript((x) => localStorage.setItem('kv.admin.tokens', JSON.stringify(x)), t);
  const page = await ctx.newPage(); await page.goto(path); return page;
}
export const meOf = (t: Tk) => call(t, 'GET', '/me');
export const selfPlayerId = async (t: Tk) => ((await meOf(t)).players as { id: string; isSelf: boolean }[]).find((p) => p.isSelf)!.id;
export async function findPlayer(t: Tk, name: string) { const r = await call<{ playerId: string; displayName: string; userId?: string }[]>(t, 'GET', `/match-players/search?q=${encodeURIComponent(name)}&sportCode=BADMINTON`); expect(r.length, `player ${name}`).toBeGreaterThan(0); return r[0]; }
export const PH = { sneha: '9000000001', coach: '9000000003', scorer: '9000000008', admin: '9000000009', selector: '9000000007', arjun: '9400000101', rohit: '9400000102', divya: '9400000103', kiran: '9400000104', vishnu: '9400000105', meera: '9400000106', anjali: '9400000107' };
/** Record points via API: sides in order. */
export async function playPoints(t: Tk, id: string, sides: (1 | 2)[]) { let last: any; for (const s of sides) last = await call(t, 'POST', `/matches/${id}/rallies`, { pointWinnerSide: s }); return last; }
export const rating = async (t: Tk, pid: string) => (await call(t, 'GET', `/players/${pid}/career?sportCode=BADMINTON`)).rating as number | null;

export const uid = async (t: Tk) => (await meOf(t)).id as string;
/** Friendly via API. `opp` = opponent player id; extra = scorerMode etc. */
export async function mkMatch(t: Tk, opp: string, extra: Record<string, unknown> = {}) {
  // PRIVATE unless a test is about visibility: journeys must never show up in anyone's Live now
  const m = await call(t, 'POST', '/matches', { sportCode: 'BADMINTON', category: 'SINGLES', format: 'SINGLE_GAME', pointsPerGame: 11, deuce: true, visibility: 'PRIVATE', players: [{ playerId: opp }], ...extra });
  track(m.id, t); return m;
}
export const accept = (t: Tk, id: string, playerId?: string) => call(t, 'POST', `/matches/${id}/invites/accept`, playerId ? { playerId } : {});
/** Score side-1 to 11 (single game) then submit. */
export async function finish(t: Tk, id: string) { await call(t, 'POST', `/matches/${id}/start`).catch(() => null); await playPoints(t, id, Array(11).fill(1)); return call(t, 'POST', `/matches/${id}/submit`, {}); }

// ---- dedicated test users (D-92): journeys never write to demo logins ----
const LET = 'abcdefghijklmnopqrstuvwxyz';
const rnd = (n: number) => Array.from({ length: n }, () => LET[Math.floor(Math.random() * LET.length)]).join('');
let seq = 0;
export type Fresh = { t: Tk; phone: string; first: string; last: string; name: string; playerId: string; userId: string };
/** A brand new adult player-only account with a unique, searchable name. */
const MADE: { id: string; owner: Tk }[] = []; const SESSIONS: { id: string; owner: Tk }[] = []; const USERS: Fresh[] = [];
export const track = (id: string, owner: Tk) => { MADE.push({ id, owner }); };
export const trackSession = (id: string, owner: Tk) => { SESSIONS.push({ id, owner }); };
export async function fresh(tag = 'Jt'): Promise<Fresh> {
  const phone = `97${String(Date.now()).slice(-7)}${seq++ % 10}`; /* 97xxxxxxxx = journey test range for seed:clean-e2e */ const first = `${tag}${rnd(4)}`; const last = `Zq${rnd(5)}`;
  await post('/auth/otp', { phone }); const r = await post('/auth/verify', { phone, otp: '123456' }); expect(r.ok, `verify ${phone}`).toBe(true);
  const t = (await r.json()) as Tk;
  await call(t, 'POST', '/me/roles', { role: 'STUDENT', playerOnly: true, selfPlayer: { firstName: first, lastName: last, dob: '1995-05-05', gender: 'MALE', sports: [{ sportCode: 'BADMINTON' }] } });
  const me = await meOf(t); const pid = (me.players as { id: string; isSelf: boolean }[]).find((p) => p.isSelf)!.id;
  const f = { t, phone, first, last, name: `${first} ${last}`, playerId: pid, userId: me.id }; USERS.push(f); return f;
}
/** A fresh selector (applies, then the admin verifies). */
export async function freshSelector(admin: Tk): Promise<Fresh> {
  const f = await fresh('Jsel'); await call(f.t, 'POST', '/selector/apply', { orgName: 'Test Org' });
  await call(admin, 'POST', `/admin/selectors/${f.userId}/verify`, { approve: true });
  const t = await post('/auth/refresh', { refreshToken: f.t.refreshToken }); f.t = (await t.json()) as Tk; return f;
}

/** A confirmed single-game friendly so both players get a rating (and show up in selector search). */
export async function ratedPair(a: Fresh, b: Fresh) {
  const m = await mkMatch(a.t, b.playerId); await accept(b.t, m.id); await finish(a.t, m.id); await call(b.t, 'POST', `/matches/${m.id}/confirm`); return m;
}

/**
 * Call from afterAll: finish (or void) every match and close every session a journey started, so nothing stays
 * SCHEDULED/LIVE in anyone's Home. Best effort, never throws.
 */
export async function cleanupAll() {
  const byUser = new Map(USERS.map((u) => [u.userId, u.t]));
  for (const { id, owner } of MADE.splice(0)) {
    try {
      let m = await call(owner, 'GET', `/matches/${id}`);
      if (['CONFIRMED', 'CANCELLED', 'VOID', 'DISPUTED'].includes(m.status)) continue;
      const scorer = (m.scorer?.userId && byUser.get(m.scorer.userId)) || owner;
      for (const sl of m.slots ?? []) if (sl.status === 'INVITED' && sl.userId) { const t = byUser.get(sl.userId); if (t) await call(t, 'POST', `/matches/${id}/invites/accept`, {}).catch(() => null); }
      m = await call(owner, 'GET', `/matches/${id}`);
      if (m.status === 'SCHEDULED') await call(scorer, 'POST', `/matches/${id}/start`).catch(() => call(owner, 'POST', `/matches/${id}/start`));
      m = await call(owner, 'GET', `/matches/${id}`);
      if (m.status === 'LIVE') { for (let i = 0; i < 25 && m.status === 'LIVE'; i++) { const live = await call(scorer, 'POST', `/matches/${id}/rallies`, { pointWinnerSide: 1 }).catch(() => null); if (live?.matchOver) break; } await call(scorer, 'POST', `/matches/${id}/submit`, {}).catch(() => null); }
      m = await call(owner, 'GET', `/matches/${id}`);
      if (m.status === 'SUBMITTED') for (const sl of m.slots ?? []) { const t = sl.userId && byUser.get(sl.userId); if (t) await call(t, 'POST', `/matches/${id}/confirm`).catch(() => null); }
    } catch { /* already gone or not ours */ }
  }
  for (const { id, owner } of SESSIONS.splice(0)) await call(owner, 'POST', `/sessions/${id}/close`).catch(() => null);
}

export const adopt = (u: { userId: string; t: Tk }) => { USERS.push(u as Fresh); };
