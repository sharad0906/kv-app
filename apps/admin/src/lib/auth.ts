'use client';
import { create } from 'zustand';
import { createApi, unwrap, type Schemas } from '@kv/api-client';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3200/v1';
const KEY = 'kv.admin.tokens';
type Tokens = { accessToken: string; refreshToken: string };

function load(): Tokens | null {
  if (typeof localStorage === 'undefined') return null;
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Tokens | null; } catch { return null; }
}
export const useSession = create<{ tokens: Tokens | null; me: Schemas['Me'] | null; hydrated: boolean; hydrate(): void; set(t: Tokens | null): void; setMe(m: Schemas['Me'] | null): void }>((set) => ({
  tokens: null, me: null, hydrated: false,
  hydrate: () => set({ tokens: load(), hydrated: true }),
  set: (t) => { if (t) localStorage.setItem(KEY, JSON.stringify(t)); else localStorage.removeItem(KEY); set({ tokens: t, ...(t ? {} : { me: null }) }); },
  setMe: (me) => set({ me }),
}));

export const api = createApi({
  baseUrl: API_URL,
  tokens: {
    getAccess: () => useSession.getState().tokens?.accessToken ?? null,
    getRefresh: () => useSession.getState().tokens?.refreshToken ?? null,
    set: (t) => useSession.getState().set(t),
    onSignedOut: () => { if (typeof window !== 'undefined') window.location.assign('/login'); },
  },
});

/** Only PLATFORM_ADMIN may use the console (AGENTS-FE: admin web). */
export function isPlatformAdmin(me: Pick<Schemas['Me'], 'roles'> | null | undefined): boolean {
  return !!me?.roles?.includes('PLATFORM_ADMIN');
}

/** Console access: platform admins (everything) and academy admins (A07 only). */
export const isAcademyOnly = (me: Pick<Schemas['Me'], 'roles'> | null | undefined) => !!me?.roles?.includes('ACADEMY_ADMIN') && !isPlatformAdmin(me);
/** Phase 2: a verified selector (SELECTOR role) sees only the selector workspace (A11). */
export const isSelectorOnly = (me: Pick<Schemas['Me'], 'roles'> | null | undefined) => !!me?.roles?.includes('SELECTOR') && !isPlatformAdmin(me) && !me?.roles?.includes('ACADEMY_ADMIN');
export const canUseConsole = (me: Pick<Schemas['Me'], 'roles'> | null | undefined) => isPlatformAdmin(me) || isAcademyOnly(me) || isSelectorOnly(me);
export const landingFor = (me: Pick<Schemas['Me'], 'roles'> | null | undefined) => (isSelectorOnly(me) ? '/selector' : isAcademyOnly(me) ? '/academies' : '/verification');
/** Nav entries a user may see: platform admin all; academy admin A07 + tournaments; selector A11 only. */
export function allowedHrefs(me: Pick<Schemas['Me'], 'roles'> | null | undefined, all: readonly string[]): string[] {
  if (isPlatformAdmin(me)) return all.filter((h) => h !== '/selector');
  if (isSelectorOnly(me)) return all.filter((h) => h === '/selector');
  if (isAcademyOnly(me)) return all.filter((h) => h === '/academies' || h === '/tournaments');
  return [];
}

export async function signIn(phone: string, otp: string): Promise<{ ok: true; landing: string } | { ok: false; code: string }> {
  try {
    const t = unwrap(await api.POST('/auth/verify', { body: { phone, otp } }));
    useSession.getState().set({ accessToken: t.accessToken, refreshToken: t.refreshToken });
    const me = unwrap(await api.GET('/me'));
    if (!canUseConsole(me)) { useSession.getState().set(null); return { ok: false, code: 'FORBIDDEN' }; }
    useSession.getState().setMe(me);
    return { ok: true, landing: landingFor(me) };
  } catch (e) {
    return { ok: false, code: (e as { code?: string }).code ?? 'UNKNOWN' };
  }
}
export function signOut() {
  void api.POST('/auth/logout').catch(() => undefined);
  useSession.getState().set(null);
}
