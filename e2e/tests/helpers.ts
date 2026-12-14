import { expect, type Page } from '@playwright/test';
import { API } from '../playwright.config';

export const MOBILE = process.env.MOBILE_URL ?? 'http://localhost:4330';
export const ADMIN = 'http://localhost:3100';
/** Test numbers are always 97xxxxxxxx (the prefix argument is kept for call sites). */
export const uniquePhone = (_prefix?: string) => `97${String(Date.now()).slice(-8)}`;
export const png = { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') };
export const pdf = { name: 'nis.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF') };

/** Mobile: phone -> OTP (OTP is 123456 in mock mode) */
export async function signIn(page: Page, phone: string) {
  await page.getByTestId('phone-input').fill(phone);
  await page.getByRole('button', { name: 'Send OTP' }).click();
  await page.getByTestId('otp-input').fill('123456');
}
/** New adult after OTP: "18 or older?" Yes -> role (default Player) -> profile (DOB is filled on the profile step by fillDob). */
export async function newAdult(page: Page, role?: RegExp) {
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  if (role) await page.getByRole('button', { name: role }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  if (!role) await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
}
export async function dismissToasts(page: Page) { await page.waitForTimeout(150); }
export async function attach(page: Page, label: string | RegExp, file: { name: string; mimeType: string; buffer: Buffer }) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: label }).click()]);
  await chooser.setFiles(file);
}
export async function apiToken(phone: string): Promise<string> {
  await fetch(`${API}/auth/otp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone }) });
  const r = await fetch(`${API}/auth/verify`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone, otp: '123456' }) });
  expect(r.ok).toBe(true);
  return (await r.json()).accessToken as string;
}

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const SESSION = join(__dirname, '..', '.admin-session.json');
/**
 * Admin tokens without burning the 3-OTP-per-15-min limit: reuse the cached rotating refresh token,
 * fall back to a fresh OTP login (admin 9000000009 from seed:admin).
 */
export async function adminTokens(): Promise<{ accessToken: string; refreshToken: string }> {
  const post = (p: string, b: unknown) => fetch(`${API}${p}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  if (existsSync(SESSION)) {
    const r = await post('/auth/refresh', { refreshToken: JSON.parse(readFileSync(SESSION, 'utf8')).refreshToken });
    if (r.ok) { const t = await r.json(); writeFileSync(SESSION, JSON.stringify(t)); return t; }
  }
  await post('/auth/otp', { phone: '9000000009' });
  const r = await post('/auth/verify', { phone: '9000000009', otp: '123456' });
  if (!r.ok) throw new Error(`admin login failed: ${r.status} ${await r.text()}`);
  const t = await r.json(); writeFileSync(SESSION, JSON.stringify(t)); return t;
}
/** Seed the admin console's localStorage session before navigation */
export async function loginAdminVia(page: Page) {
  const t = await adminTokens();
  await page.addInitScript((tk) => localStorage.setItem('kv.admin.tokens', JSON.stringify({ accessToken: tk.accessToken, refreshToken: tk.refreshToken })), t);
}

/** Onboarding "Where do you play?" step: choose Kochi manually if it is shown (new users only). */
export async function chooseCityIfAsked(page: Page) {
  const title = page.getByTestId('loc-title');
  if (!(await title.waitFor({ timeout: 8000 }).then(() => true, () => false))) return;
  await page.getByRole('button', { name: 'Choose city manually' }).click();
  await page.getByRole('button', { name: /^Kochi/ }).first().click();
}

/** Fresh coach (own phone) created through the API: returns phone and access token. */
export async function freshCoach(): Promise<{ phone: string; token: string }> {
  const phone = uniquePhone('9'); const token = await apiToken(phone);
  const r = await fetch(`${API}/coach/profile`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ displayName: `Acad Coach ${phone.slice(-4)}`, bio: 'A coach who joins academies for end to end testing of the invite, accept and remove flows only.', languages: ['English'] }) });
  expect(r.ok).toBe(true);
  return { phone, token };
}
export async function tokensFor(phone: string): Promise<{ accessToken: string; refreshToken: string }> {
  await fetch(`${API}/auth/otp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone }) });
  const r = await fetch(`${API}/auth/verify`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone, otp: '123456' }) });
  return r.json();
}
