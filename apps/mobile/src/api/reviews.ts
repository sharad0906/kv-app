import { useMutation, useQueryClient } from '@tanstack/react-query';
import { track } from '../lib/analytics';
import { unwrap } from '@kv/api-client';
import type { Schemas } from '@kv/api-client';
import { api } from '../lib/api';

export const REVIEW_TAGS = ['PUNCTUAL', 'TECHNICAL', 'MOTIVATING', 'SAFE', 'GOOD_WITH_KIDS', 'VALUE_FOR_MONEY'] as const;
const refresh = (qc: ReturnType<typeof useQueryClient>) => { void qc.invalidateQueries({ queryKey: ['coach'] }); void qc.invalidateQueries({ queryKey: ['enrolments'] }); };

export function useCreateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (b: { enrolmentId: string; stars: number; tags: Schemas['ReviewTag'][]; body?: string }) => unwrap(await api.POST('/reviews', { body: b })),
    onSuccess: () => { track('review_submitted'); refresh(qc); },
  });
}
export function useReplyReview() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { id: string; body: string }) => unwrap(await api.POST('/reviews/{reviewId}/reply', { params: { path: { reviewId: v.id } }, body: { body: v.body } })), onSuccess: () => refresh(qc) });
}
export function useReport() {
  return useMutation({ mutationFn: async (b: { targetType: 'REVIEW' | 'CHAT_THREAD' | 'COACH' | 'USER'; targetId: string; reason: string }) => unwrap(await api.POST('/reports', { body: b })) });
}
