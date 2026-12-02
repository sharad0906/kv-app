import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';

export function useNotifications() {
  const authed = useAuth((s) => !!s.tokens);
  return useInfiniteQuery({
    queryKey: ['notifications'], enabled: authed, initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/notifications', { params: { query: { cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export function useReadAll() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async () => unwrap(await api.POST('/notifications/read-all')), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['notifications'] }); void qc.invalidateQueries({ queryKey: ['me'] }); } });
}
export const registerDevice = async (platform: 'android' | 'ios' | 'web', pushToken: string, appVersion?: string) =>
  unwrap(await api.POST('/me/devices', { body: { platform, pushToken, appVersion } }));
