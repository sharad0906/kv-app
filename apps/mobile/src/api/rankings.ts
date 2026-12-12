import { useInfiniteQuery } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';
import { buildLeaderboardQuery, type Sel } from '../features/rankings/util';

export function useLeaderboard(s: Sel, city?: { id?: string; state?: string }) {
  return useInfiniteQuery({
    queryKey: ['leaderboard', s, city?.id ?? null], enabled: !!s.sportCode && s.type !== 'PLAYER', initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/leaderboards', { params: { query: { ...buildLeaderboardQuery(s, city), cursor: pageParam } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
