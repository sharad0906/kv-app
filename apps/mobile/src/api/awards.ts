import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';

/** Volleyball awards (D-186, V5). Shapes assumed until the yaml carries them (VB-BE-23); every field is optional-safe. */
export type AwardCode = 'BEST_SMASHER' | 'BEST_BLOCKER' | 'BEST_DEFENDER' | 'BEST_LIBERO' | 'BEST_SETTER' | 'MVP';
export type MatchAward = { award: AwardCode; playerId?: string | null; displayName?: string | null; score?: number | null; sideNo?: number | null };
/** CC-38: Match.volleyball.awards[] and awardsHint. CC-39: PlayerCareer.awards = { CODE: count }. */
export type AwardCount = { award: AwardCode; count: number };
export type Highlight = { id?: string; award: AwardCode; playerId?: string | null; displayName?: string | null; matchId?: string | null; sportCode?: string; isMine?: boolean; at?: string | null };
export const AWARD_ORDER: AwardCode[] = ['MVP', 'BEST_SMASHER', 'BEST_BLOCKER', 'BEST_DEFENDER', 'BEST_LIBERO', 'BEST_SETTER'];
export const AWARD_GLYPH: Record<AwardCode, string> = { MVP: '🏆', BEST_SMASHER: '💥', BEST_BLOCKER: '🧱', BEST_DEFENDER: '🛡', BEST_LIBERO: '🦸', BEST_SETTER: '🎯' };
/** Awards in display order, unknown codes dropped. */
/** Career map {CODE: n} to counts. */
export const toCounts = (m?: Record<string, number> | null): AwardCount[] => Object.entries(m ?? {}).map(([award, count]) => ({ award: award as AwardCode, count }));
export const sortAwards = <T extends { award: string }>(xs?: T[]): T[] => AWARD_ORDER.flatMap((a) => (xs ?? []).filter((x) => x.award === a));
/** "Best defender ×3" (count of 1 reads plain). */
export const countLabel = (name: string, n: number) => (n > 1 ? `${name} ×${n}` : name);

export const useHighlights = (enabled = true) => useQuery({ queryKey: ['highlights'], enabled, retry: false, queryFn: async () => (unwrap(await api.GET('/me/highlights')).items ?? []) as Highlight[] });
