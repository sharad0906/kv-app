import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';

export function useCompetitions(f: { status?: Schemas['CompetitionStatus']; mine?: boolean }) {
  return useInfiniteQuery({ queryKey: ['competitions', f], initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/competitions', { params: { query: { status: f.status, mine: f.mine || undefined, cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined });
}
export const useCompetition = (id?: string) => useQuery({ queryKey: ['competition', id], enabled: !!id, queryFn: async () => unwrap(await api.GET('/competitions/{id}', { params: { path: { id: id! } } })) });
export const useEntries = (id?: string) => useQuery({ queryKey: ['competition-entries', id], enabled: !!id, queryFn: async () => unwrap(await api.GET('/competitions/{id}/entries', { params: { path: { id: id! } } })) });
export const useFixture = (id?: string, category?: Schemas['MatchCategory']) => useQuery({ queryKey: ['fixture', id, category], enabled: !!id && !!category, refetchInterval: 15000,
  queryFn: async () => unwrap(await api.GET('/competitions/{id}/fixture', { params: { path: { id: id! }, query: { category: category! } } })) });

export function useEntryActions(id: string) {
  const qc = useQueryClient(); const done = () => { for (const k of ['competition', 'competition-entries', 'competitions', 'fixture']) void qc.invalidateQueries({ queryKey: [k] }); };
  return {
    enter: useMutation({ mutationFn: async (b: Schemas['CompetitionEntryCreate']) => unwrap(await api.POST('/competitions/{id}/entries', { params: { path: { id } }, body: b })), onSuccess: done }),
    withdraw: useMutation({ mutationFn: async (entryId: string) => unwrap(await api.DELETE('/competitions/{id}/entries', { params: { path: { id }, query: { entryId } } })), onSuccess: done }),
    accept: useMutation({ mutationFn: async (entryId: string) => unwrap(await api.POST('/competitions/{id}/entries/{entryId}/accept', { params: { path: { id, entryId } } })), onSuccess: done }),
  };
}
