'use client';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from './auth';

export const useSports = () => useQuery({ queryKey: ['sports'], queryFn: async () => unwrap(await api.GET('/sports')) });
export const useCities = () => useQuery({ queryKey: ['cities'], queryFn: async () => unwrap(await api.GET('/cities')), staleTime: 3600_000 });
export function useSaveSport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (s: Schemas['Sport']) => unwrap(await api.PUT('/admin/sports/{sportCode}', { params: { path: { sportCode: s.code } }, body: s })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sports'] }),
  });
}
export const useForceEnable = () => useMutation({
  mutationFn: async (v: { sportCode: string; cityId: string; forceEnabled: boolean }) =>
    unwrap(await api.PUT('/admin/sports/{sportCode}/cities/{cityId}', { params: { path: { sportCode: v.sportCode, cityId: v.cityId } }, body: { forceEnabled: v.forceEnabled } })),
});
export const useSaveConfig = () => useMutation({
  mutationFn: async (v: { key: string; value: unknown }) => unwrap(await api.PUT('/admin/config/{key}', { params: { path: { key: v.key } }, body: { value: v.value } })),
});

export function useVerifications(status: Schemas['VerificationStatus'] = 'SUBMITTED') {
  return useInfiniteQuery({
    queryKey: ['verifications', status], initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/admin/verifications', { params: { query: { status, cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export function useDecision() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { coachId: string; sportCode: string; decision: 'APPROVE' | 'REJECT' | 'REQUEST_INFO' | 'SUSPEND'; reason?: string; policeVerified?: boolean; verifiedCredentialIds?: string[] }) => {
      const { coachId, sportCode, ...body } = v;
      return unwrap(await api.POST('/admin/verifications/{coachId}/{sportCode}/decision', { params: { path: { coachId, sportCode } }, body }));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['verifications'] }),
  });
}

export function useRefunds(status: Schemas['RefundStatus']) {
  return useInfiniteQuery({
    queryKey: ['refunds', status], initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/admin/refunds', { params: { query: { status, cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export function useRefundDecision() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { refundId: string; approve: boolean; approvedPaise?: number; note?: string }) => {
      const { refundId, ...body } = v;
      return unwrap(await api.POST('/admin/refunds/{refundId}/decision', { params: { path: { refundId } }, body }));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['refunds'] }),
  });
}
