import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';

const P = (id: string) => ({ params: { path: { id } } });
export const useMyPlaySessions = () => useQuery({ queryKey: ['play-sessions'], queryFn: async () => unwrap(await api.GET('/sessions')) });
export const usePlaySession = (id?: string) => useQuery({ queryKey: ['play-session', id], enabled: !!id, refetchInterval: 8000, queryFn: async () => unwrap(await api.GET('/sessions/{id}', P(id!))) });
export const useFollows = () => useQuery({ queryKey: ['follows'], queryFn: async () => unwrap(await api.GET('/follows')) });

function useDone() { const qc = useQueryClient(); return () => { for (const k of ['play-sessions', 'play-session', 'follows', 'match', 'matches', 'match-live', 'competition']) void qc.invalidateQueries({ queryKey: [k] }); }; }

export function useCreatePlaySession() {
  const done = useDone();
  return useMutation({ mutationFn: async (b: Schemas['PlaySessionCreate']) => unwrap(await api.POST('/sessions', { body: b })), onSuccess: done });
}
export function usePlaySessionActions(id: string) {
  const done = useDone();
  return {
    invite: useMutation({ mutationFn: async (b: Schemas['PlaySessionMemberInvite']) => unwrap(await api.POST('/sessions/{id}/members', { ...P(id), body: b })), onSuccess: done }),
    respond: useMutation({ mutationFn: async (v: { userId: string; accept: boolean }) => unwrap(await api.PATCH('/sessions/{id}/members/{userId}', { params: { path: { id, userId: v.userId } }, body: { accept: v.accept } })), onSuccess: done }),
    remove: useMutation({ mutationFn: async (userId: string) => unwrap(await api.DELETE('/sessions/{id}/members/{userId}', { params: { path: { id, userId } } })), onSuccess: done }),
    queueMatch: useMutation({ mutationFn: async (b: Schemas['MatchCreate']) => unwrap(await api.POST('/sessions/{id}/matches', { ...P(id), body: b })), onSuccess: done }),
    reorder: useMutation({ mutationFn: async (matchIds: string[]) => unwrap(await api.PATCH('/sessions/{id}/matches', { ...P(id), body: { matchIds } })), onSuccess: done }),
    reopen: useMutation({ mutationFn: async () => unwrap(await api.POST('/sessions/{id}/reopen', P(id))), onSuccess: done }),
    clone: useMutation({ mutationFn: async (b: { name?: string; startsAt?: string }) => unwrap(await api.POST('/sessions/{id}/clone', { ...P(id), body: b })), onSuccess: done }),
    close: useMutation({ mutationFn: async () => unwrap(await api.POST('/sessions/{id}/close', P(id))), onSuccess: done }),
    follow: useMutation({ mutationFn: async (on: boolean) => (on ? unwrap(await api.POST('/sessions/{id}/follow', P(id))) : unwrap(await api.DELETE('/sessions/{id}/follow', P(id)))), onSuccess: done }),
  };
}
export function useFollowCompetition(id: string) {
  const done = useDone();
  return useMutation({ mutationFn: async (on: boolean) => (on ? unwrap(await api.POST('/competitions/{id}/follow', P(id))) : unwrap(await api.DELETE('/competitions/{id}/follow', P(id)))), onSuccess: done });
}
export function useScorerActions(matchId: string) {
  const done = useDone();
  return {
    nominate: useMutation({ mutationFn: async (userId: string) => unwrap(await api.PUT('/matches/{id}/scorer', { ...P(matchId), body: { userId } })), onSuccess: done }),
    handover: useMutation({ mutationFn: async (userId: string) => unwrap(await api.POST('/matches/{id}/handover', { ...P(matchId), body: { userId } })), onSuccess: done }),
    accept: useMutation({ mutationFn: async () => unwrap(await api.POST('/matches/{id}/scorer/accept', P(matchId))), onSuccess: done }),
    decline: useMutation({ mutationFn: async () => unwrap(await api.POST('/matches/{id}/scorer/decline', P(matchId))), onSuccess: done }),
  };
}
