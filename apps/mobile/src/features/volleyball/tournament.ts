import { useQuery } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../../lib/api';
import type { AwardCode } from '../../api/awards';

/** V6 team tournaments (CC-40/41); read loosely. */
export type TeamRow = { entryId?: string; label?: string; rank?: number; played?: number; wins?: number; losses?: number; points?: number; setsWon?: number; setsLost?: number; pointsFor?: number; pointsAgainst?: number; gameDiff?: number; pointDiff?: number; group?: string | null };
export type TeamEntryX = { teamId?: string | null; teamName?: string | null; members?: { displayName?: string | null; role?: string; isGuest?: boolean }[] | null; players?: { displayName?: string | null; role?: string }[] | null };
export type FixtureX = { pools?: { poolNo?: number; name?: string; table?: TeamRow[] }[] | null; table?: TeamRow[] | null; fixtureType?: string };
export type TourAward = { award: AwardCode; displayName?: string | null; teamName?: string | null; playerId?: string | null; score?: number | null; matches?: number };

export const isTeamCat = (c?: string | null) => c === 'TEAM';
/** Entry label: the team name for volleyball, else the players (badminton unchanged). */
export const teamEntryName = (e: TeamEntryX): string => e.teamName ?? '';
/** Players listed under a team: "Asha (S), Ravi, ..." as one line; libero marked. */
export const rosterLine = (e: TeamEntryX): string => (e.members ?? e.players ?? []).map((m) => `${m.displayName ?? '?'}${m.role === 'LIBERO' ? ' (L)' : ''}`).join(', ');
/** Table columns for a volleyball round robin (D-171): points first, then W/L, sets, points. */
export const vbCells = (r: TeamRow): (string | number)[] => [r.points ?? 0, r.wins ?? 0, r.losses ?? 0, `${r.setsWon ?? 0}-${r.setsLost ?? 0}`, `${r.pointsFor ?? 0}-${r.pointsAgainst ?? 0}`];
/** Standings blocks to show: pools when the API sends pools[] (CC-40), else the single table. */
export const tableBlocks = (f: FixtureX): { name?: string; rows: TeamRow[] }[] => (f.pools?.length ? f.pools.map((g) => ({ name: g.name ?? String(g.poolNo ?? ''), rows: g.table ?? [] })) : f.table?.length ? [{ rows: f.table as TeamRow[] }] : []);

export const useTourAwards = (id?: string, enabled = true) => useQuery({ queryKey: ['competition-awards', id], enabled: !!id && enabled, retry: false,
  queryFn: async () => { const r = (await api.GET('/competitions/{id}/awards' as never, { params: { path: { id: id! } } } as never)) as { data?: { awards?: TourAward[] }; error?: unknown }; return (unwrap(r as never) as { awards?: TourAward[] }).awards ?? []; } });
