import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';

export const useMyContactRequests = (status?: 'PENDING' | 'ACCEPTED' | 'DECLINED') => useQuery({ queryKey: ['contact-requests', status ?? 'all'], queryFn: async () => unwrap(await api.GET('/me/contact-requests', { params: { query: { status } } })) });
export function useRespondContact() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { id: string; accept: boolean }) => unwrap(await api.POST('/contact-requests/{id}/respond', { params: { path: { id: v.id } }, body: { accept: v.accept } })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['contact-requests'] }); } });
}
export const useApplySelector = () => useMutation({ mutationFn: async (orgName: string) => unwrap(await api.POST('/selector/apply', { body: { orgName } })) });
