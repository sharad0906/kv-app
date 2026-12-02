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

export function useAdminReviews(status: Schemas['ReviewStatus']) {
  return useInfiniteQuery({
    queryKey: ['admin-reviews', status], initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/admin/reviews', { params: { query: { status, cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export function useModerateReview() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { reviewId: string; status: 'PUBLISHED' | 'HIDDEN'; note?: string }) => { const { reviewId, ...body } = v; return unwrap(await api.POST('/admin/reviews/{reviewId}/moderate', { params: { path: { reviewId } }, body })); }, onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-reviews'] }) });
}
export const useAdminReports = (status: 'OPEN' | 'ACTIONED' | 'DISMISSED') => useQuery({ queryKey: ['admin-reports', status], queryFn: async () => unwrap(await api.GET('/admin/reports', { params: { query: { status } } })) });
export function useResolveReport() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { reportId: string; status: 'ACTIONED' | 'DISMISSED'; note?: string }) => { const { reportId, ...body } = v; return unwrap(await api.POST('/admin/reports/{reportId}/resolve', { params: { path: { reportId } }, body })); }, onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-reports'] }) });
}
export const useSportRequests = () => useQuery({ queryKey: ['sport-requests'], queryFn: async () => unwrap(await api.GET('/admin/sport-requests')) });
export const useAdminUsers = (q: string) => useQuery({ queryKey: ['admin-users', q], enabled: q.trim().length >= 2, queryFn: async () => unwrap(await api.GET('/admin/users', { params: { query: { q: q.trim() } } })) });
export function useSuspendUser() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { userId: string; suspended: boolean; reason: string }) => { const { userId, ...body } = v; return unwrap(await api.POST('/admin/users/{userId}/suspend', { params: { path: { userId } }, body })); }, onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }) });
}
