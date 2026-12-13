import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Team } from '../features/volleyball/teams';

/** VB-BE-06 /teams (not in the yaml yet): untyped until the contract lands. */
type Raw = { GET: (u: string, o?: unknown) => Promise<{ data?: unknown; error?: unknown }>; POST: (u: string, o: unknown) => Promise<{ data?: unknown; error?: unknown }>; PUT: (u: string, o: unknown) => Promise<{ data?: unknown; error?: unknown }>; DELETE: (u: string, o: unknown) => Promise<{ data?: unknown; error?: unknown }> };
const raw = () => api as unknown as Raw;
const ok = <T,>(r: { data?: unknown; error?: unknown }): T => { if (r.error) throw r.error; return (r.data ?? null) as T; };
const list = (d: unknown): Team[] => (Array.isArray(d) ? d : (d as { items?: Team[] } | null)?.items ?? []) as Team[];
/** My teams, or other people's teams matching a name (search needs 2+ letters). */
export const useTeams = (q = '', mine = true, sportCode = 'VOLLEYBALL') => useQuery({ queryKey: ['teams', mine, q, sportCode], enabled: mine || q.trim().length >= 2, queryFn: async () => list(ok(await raw().GET('/teams', { params: { query: { sportCode, ...(mine ? { mine: true } : { q: q.trim() }) } } }))) });
export const useTeam = (id?: string) => useQuery({ queryKey: ['team', id], enabled: !!id && id !== 'new', queryFn: async () => ok<Team>(await raw().GET('/teams/{id}', { params: { path: { id } } })) });
export function useTeamActions(id?: string) {
  const qc = useQueryClient(); const done = () => { void qc.invalidateQueries({ queryKey: ['teams'] }); void qc.invalidateQueries({ queryKey: ['team'] }); };
  return {
    save: useMutation({ mutationFn: async (b: unknown) => ok<Team>(id && id !== 'new' ? await raw().PUT('/teams/{id}', { params: { path: { id } }, body: b }) : await raw().POST('/teams', { body: b })), onSuccess: done }),
    remove: useMutation({ mutationFn: async () => ok(await raw().DELETE('/teams/{id}', { params: { path: { id } } })), onSuccess: done }),
  };
}
export const useCreateTeam = () => useTeamActions().save;
