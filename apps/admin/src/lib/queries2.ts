'use client';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from './auth';
import { selectorQuery, type SelFilters } from './phase2';

const inv = (qc: ReturnType<typeof useQueryClient>, ...keys: string[]) => keys.forEach((k) => void qc.invalidateQueries({ queryKey: [k] }));

export const useCompetitions = () => useInfiniteQuery({ queryKey: ['competitions'], initialPageParam: undefined as string | undefined,
  queryFn: async ({ pageParam }) => unwrap(await api.GET('/competitions', { params: { query: { cursor: pageParam, limit: 30 } } })), getNextPageParam: (p) => p.nextCursor ?? undefined });
export const useCompetition = (id?: string) => useQuery({ queryKey: ['competition', id], enabled: !!id, queryFn: async () => unwrap(await api.GET('/competitions/{id}', { params: { path: { id: id! } } })) });
export const useCompEntries = (id?: string) => useQuery({ queryKey: ['comp-entries', id], enabled: !!id, queryFn: async () => unwrap(await api.GET('/competitions/{id}/entries', { params: { path: { id: id! } } })) });
export const useCompFixture = (id?: string, category?: Schemas['MatchCategory'], enabled = true) => useQuery({ queryKey: ['comp-fixture', id, category], enabled: !!id && !!category && enabled, retry: false,
  queryFn: async () => unwrap(await api.GET('/competitions/{id}/fixture', { params: { path: { id: id! }, query: { category: category! } } })) });
export function useCompetitionAdmin() {
  const qc = useQueryClient(); const done = () => inv(qc, 'competitions', 'competition', 'comp-entries', 'comp-fixture');
  return {
    create: useMutation({ mutationFn: async (b: Schemas['CompetitionCreate']) => unwrap(await api.POST('/competitions', { body: b })), onSuccess: done }),
    patch: useMutation({ mutationFn: async (v: { id: string; body: Schemas['CompetitionPatch'] }) => unwrap(await api.PATCH('/competitions/{id}', { params: { path: { id: v.id } }, body: v.body })), onSuccess: done }),
    generate: useMutation({ mutationFn: async (v: { id: string; body: Schemas['FixtureGenerate'] }) => unwrap(await api.POST('/competitions/{id}/fixture', { params: { path: { id: v.id } }, body: v.body })), onSuccess: done }),
  };
}

export const useDisputes = () => useInfiniteQuery({ queryKey: ['disputes'], initialPageParam: undefined as string | undefined,
  queryFn: async ({ pageParam }) => unwrap(await api.GET('/admin/matches/disputes', { params: { query: { cursor: pageParam, limit: 30 } } })), getNextPageParam: (p) => p.nextCursor ?? undefined });
export const useAudit = (matchId?: string) => useQuery({ queryKey: ['audit', matchId], enabled: !!matchId, queryFn: async () => unwrap(await api.GET('/matches/{id}/rallies/audit', { params: { path: { id: matchId! }, query: { limit: 50 } } })) });
export function useResolve() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { id: string; body: Schemas['MatchResolve'] }) => unwrap(await api.POST('/matches/{id}/resolve', { params: { path: { id: v.id } }, body: v.body })), onSuccess: () => inv(qc, 'disputes', 'audit') });
}

export const useSelectorApps = (status?: 'PENDING' | 'VERIFIED' | 'REJECTED') => useQuery({ queryKey: ['selector-apps', status], queryFn: async () => unwrap(await api.GET('/admin/selectors', { params: { query: { status } } })) });
export function useVerifySelector() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { userId: string; approve: boolean }) => unwrap(await api.POST('/admin/selectors/{userId}/verify', { params: { path: { userId: v.userId } }, body: { approve: v.approve } })), onSuccess: () => inv(qc, 'selector-apps') });
}

export const useSelectorSearch = (f: SelFilters, on: boolean) => useInfiniteQuery({ queryKey: ['selector-players', f], enabled: on, initialPageParam: undefined as string | undefined,
  queryFn: async ({ pageParam }) => unwrap(await api.GET('/selector/players', { params: { query: { ...selectorQuery(f), cursor: pageParam } } })), getNextPageParam: (p) => p.nextCursor ?? undefined });
export const useShortlists = () => useQuery({ queryKey: ['shortlists'], queryFn: async () => unwrap(await api.GET('/selector/shortlists')) });
export const useShortlistPlayers = (id?: string) => useQuery({ queryKey: ['shortlist-players', id], enabled: !!id, queryFn: async () => unwrap(await api.GET('/selector/shortlists/{id}/players', { params: { path: { id: id! } } })) });
export function useShortlistActions() {
  const qc = useQueryClient(); const done = () => inv(qc, 'shortlists', 'shortlist-players');
  return {
    create: useMutation({ mutationFn: async (b: Schemas['ShortlistInput']) => unwrap(await api.POST('/selector/shortlists', { body: b })), onSuccess: done }),
    remove: useMutation({ mutationFn: async (id: string) => unwrap(await api.DELETE('/selector/shortlists/{id}', { params: { path: { id } } })), onSuccess: done }),
    add: useMutation({ mutationFn: async (v: { id: string; body: Schemas['ShortlistPlayerInput'] }) => unwrap(await api.POST('/selector/shortlists/{id}/players', { params: { path: { id: v.id } }, body: v.body })), onSuccess: done }),
    drop: useMutation({ mutationFn: async (v: { id: string; playerId: string }) => unwrap(await api.DELETE('/selector/shortlists/{id}/players', { params: { path: { id: v.id }, query: { playerId: v.playerId } } })), onSuccess: done }),
  };
}
export function useApplySelector() { return useMutation({ mutationFn: async (orgName: string) => unwrap(await api.POST('/selector/apply', { body: { orgName } })) }); }

export const useSelectorRequests = () => useQuery({ queryKey: ['selector-requests'], queryFn: async () => unwrap(await api.GET('/selector/contact-requests')) });
export function useRequestContact() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { playerId: string; message?: string }) => unwrap(await api.POST('/selector/contact-requests', { body: v })), onSuccess: () => inv(qc, 'selector-requests', 'selector-players', 'shortlist-players') });
}
