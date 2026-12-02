import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { uuid } from '../lib/time';

export const usePlayerSport = (playerId?: string, sportCode?: string) => useQuery({ queryKey: ['player-sport', playerId, sportCode], enabled: !!playerId && !!sportCode, queryFn: async () => unwrap(await api.GET('/players/{playerId}/sports/{sportCode}', { params: { path: { playerId: playerId!, sportCode: sportCode as never } } })) });
export function usePlayerAssessments(playerId?: string, sportCode?: string, limit = 10) {
  return useInfiniteQuery({
    queryKey: ['player-assessments', playerId, sportCode], enabled: !!playerId && !!sportCode, initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/players/{playerId}/assessments', { params: { path: { playerId: playerId! }, query: { sportCode: sportCode as never, cursor: pageParam, limit } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export function useSaveAssessment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (b: Schemas['AssessmentInput']) => unwrap(await api.POST('/assessments', { params: { header: { 'Idempotency-Key': uuid() } }, body: b })),
    onSuccess: (_a, b) => { for (const k of ['player-sport', 'player-assessments', 'coach']) void qc.invalidateQueries({ queryKey: [k] }); void qc.invalidateQueries({ queryKey: ['player-sport', b.playerId] }); },
  });
}
export const useAssessmentsDue = () => useQuery({ queryKey: ['coach', 'assessments-due'], queryFn: async () => unwrap(await api.GET('/coach/assessments-due')) });
