import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';

/** Volleyball awards (D-186, V5). Shapes assumed until the yaml carries them (VB-BE-23); every field is optional-safe. */
export type AwardCode = 'BEST_SMASHER' | 'BEST_BLOCKER' | 'BEST_DEFENDER' | 'BEST_LIBERO' | 'BEST_SETTER' | 'MVP';
export type MatchAward = { award: AwardCode; playerId?: string | null; displayName?: string | null; score?: number | null; sideNo?: number | null };
export type MatchAwards = { matchId?: string; scoringMode?: 'QUICK' | 'DETAILED'; awards?: MatchAward[] };
export type AwardCount = { award: AwardCode; count: number };
export type Highlight = { id?: string; award: AwardCode; playerId?: string | null; displayName?: string | null; matchId?: string | null; sportCode?: string; isMe?: boolean; awardedAt?: string | null };
export const AWARD_ORDER: AwardCode[] = ['MVP', 'BEST_SMASHER', 'BEST_BLOCKER', 'BEST_DEFENDER', 'BEST_LIBERO', 'BEST_SETTER'];
export const AWARD_GLYPH: Record<AwardCode, string> = { MVP: '🏆', BEST_SMASHER: '💥', BEST_BLOCKER: '🧱', BEST_DEFENDER: '🛡', BEST_LIBERO: '🦸', BEST_SETTER: '🎯' };
/** Awards in display order, unknown codes dropped. */
export const sortAwards = <T extends { award: string }>(xs?: T[]): T[] => AWARD_ORDER.flatMap((a) => (xs ?? []).filter((x) => x.award === a));
/** "Best defender ×3" (count of 1 reads plain). */
export const countLabel = (name: string, n: number) => (n > 1 ? `${name} ×${n}` : name);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const raw = api as any;
export const useMatchAwards = (matchId?: string, enabled = true) => useQuery({ queryKey: ['match-awards', matchId], enabled: !!matchId && enabled, retry: false,
  queryFn: async () => unwrap(await raw.GET('/matches/{id}/awards', { params: { path: { id: matchId } } })) as MatchAwards });
export const useHighlights = (enabled = true) => useQuery({ queryKey: ['highlights'], enabled, retry: false,
  queryFn: async () => { const r = unwrap(await raw.GET('/highlights', { params: { query: { sportCode: 'VOLLEYBALL', days: 14 } } })) as { items?: Highlight[] } | Highlight[]; return Array.isArray(r) ? r : r.items ?? []; } });
