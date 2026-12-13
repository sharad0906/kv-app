import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';

/** CC-34 teams. My teams, or other teams of the sport matching a name (2+ letters) to pick an opponent. */
export const useTeams = (q = '', mine = true, sportCode = 'VOLLEYBALL') => useQuery({ queryKey: ['teams', mine, q, sportCode], enabled: mine || q.trim().length >= 2,
  queryFn: async () => (unwrap(await api.GET('/teams', { params: { query: { sportCode, ...(mine ? { mine: true } : { q: q.trim() }) } } })).items ?? []) });
export const useTeam = (id?: string) => useQuery({ queryKey: ['team', id], enabled: !!id && id !== 'new', queryFn: async () => unwrap(await api.GET('/teams/{id}', { params: { path: { id: id! } } })) });
type Body = { name: string; sportCode: string; members: { role: 'STARTER' | 'BENCH' | 'LIBERO'; playerId?: string; guestName?: string }[] };
export function useTeamActions(id?: string) {
  const qc = useQueryClient(); const done = () => { void qc.invalidateQueries({ queryKey: ['teams'] }); void qc.invalidateQueries({ queryKey: ['team'] }); };
  return {
    save: useMutation({ mutationFn: async (b: Body) => unwrap(id && id !== 'new' ? await api.PATCH('/teams/{id}', { params: { path: { id } }, body: { name: b.name, members: b.members } }) : await api.POST('/teams', { body: b })), onSuccess: done }),
    remove: useMutation({ mutationFn: async () => unwrap(await api.DELETE('/teams/{id}', { params: { path: { id: id! } } })), onSuccess: done }),
  };
}
