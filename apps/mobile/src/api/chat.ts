import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';

export function useThreads() {
  const authed = useAuth((s) => !!s.tokens);
  return useQuery({ queryKey: ['chat', 'threads'], enabled: authed, refetchInterval: 15000, queryFn: async () => unwrap(await api.GET('/chat/threads', { params: { query: { limit: 50 } } })) });
}
export function useMessages(threadId?: string) {
  return useInfiniteQuery({
    queryKey: ['chat', 'messages', threadId], enabled: !!threadId, refetchInterval: 5000, initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/chat/threads/{threadId}/messages', { params: { path: { threadId: threadId! }, query: { cursor: pageParam, limit: 30 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export function useStartThread() {
  return useMutation({ mutationFn: async (b: { coachId?: string; memberUserId?: string; sportCode?: string }) => unwrap(await api.POST('/chat/threads', { body: b as never })) });
}
export function useSendMessage(threadId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (b: { body?: string; imageKey?: string }) => unwrap(await api.POST('/chat/threads/{threadId}/messages', { params: { path: { threadId: threadId! } }, body: b })),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['chat'] }); },
  });
}
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (threadId: string) => unwrap(await api.POST('/chat/threads/{threadId}/read', { params: { path: { threadId } } })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['chat', 'threads'] }); } });
}
