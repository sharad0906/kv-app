import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';

export function useMySessions(tab: 'UPCOMING' | 'PAST', playerId?: string) {
  const a = useAuth((s) => !!s.tokens);
  return useInfiniteQuery({
    queryKey: ['me-sessions', tab, playerId ?? null], enabled: a, initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/me/sessions', { params: { query: { tab, playerId, cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export const useHome = () => { const a = useAuth((s) => !!s.tokens); return useQuery({ queryKey: ['home'], enabled: a, queryFn: async () => unwrap(await api.GET('/me/home')) }); };
