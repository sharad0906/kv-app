import type { Schemas } from '@kv/api-client';

/** PROGRESS = coach-assessment leaderboard; PLAYER = match-based, coming soon (no query). */
export type LbType = 'COACH' | 'PROGRESS' | 'PLAYER' | 'ACADEMY'; export type Scope = 'CITY' | 'STATE' | 'INDIA';
export type Sel = { type: LbType; sportCode?: string; scope: Scope; gender?: 'MALE' | 'FEMALE'; ageBand?: 'U12' | 'U14' | 'U16' | 'U18' | 'U23' | 'OPEN' };
export const AGE_BANDS = ['U12', 'U14', 'U16', 'U18', 'U23', 'OPEN'] as const;
/** Query for GET /leaderboards. Gender and age band only apply to PLAYER boards (BR-23). */
export function buildLeaderboardQuery(s: Sel, city?: { id?: string; state?: string }) {
  return {
    type: s.type, sportCode: s.sportCode as never, scope: s.scope, limit: 25,
    ...(s.scope === 'CITY' && city?.id ? { cityId: city.id } : {}), ...(s.scope === 'STATE' && city?.state ? { state: city.state } : {}),
    ...((s.type === 'PLAYER' || s.type === 'PROGRESS') && s.gender ? { gender: s.gender } : {}), ...((s.type === 'PLAYER' || s.type === 'PROGRESS') && s.ageBand ? { ageBand: s.ageBand } : {}),
  };
}
type Entry = Schemas['LeaderboardEntry'];
/** Podium order: 2nd, 1st, 3rd (centre is the tallest). */
export function podium(items: Entry[]): { top: Entry[]; rest: Entry[] } {
  const top3 = items.slice(0, 3); const order = [1, 0, 2].map((i) => top3[i]).filter(Boolean);
  return { top: order, rest: items.slice(3) };
}
/** Pin the caller's row below the list when it is not among the loaded items. */
export const pinnedMe = (me: Entry | null | undefined, items: Entry[]): Entry | null => (me && !items.some((i) => i.entityId === me.entityId) ? me : null);
export function changeMark(d?: number): { text: string; tone: 'up' | 'down' | 'flat' } { return !d ? { text: '–', tone: 'flat' } : d > 0 ? { text: `▲ ${d}`, tone: 'up' } : { text: `▼ ${Math.abs(d)}`, tone: 'down' }; }
export const defaultSport = (mine: string[] | undefined, all: { code: string }[] | undefined) => mine?.find((c) => all?.some((s) => s.code === c)) ?? all?.[0]?.code;
export const typesFor = (): LbType[] => ['COACH', 'PROGRESS', 'PLAYER', 'ACADEMY'];
