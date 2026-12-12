import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';

const useAuthed = () => useAuth((s) => !!s.tokens);
export const useMyAcademy = () => { const a = useAuthed(); return useQuery({ queryKey: ['academy', 'mine'], enabled: a, retry: false, queryFn: async () => unwrap(await api.GET('/academies/mine')) }); };
export const useAcademyEarnings = (id: string | undefined, month: string) => useQuery({ queryKey: ['academy', id, 'earnings', month], enabled: !!id, queryFn: async () => unwrap(await api.GET('/academies/{academyId}/earnings', { params: { path: { academyId: id! }, query: { month } } })) });
export function useCreateAcademy() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (b: { name: string; cityId: string }) => unwrap(await api.POST('/academies', { body: b })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['academy'] }); void qc.invalidateQueries({ queryKey: ['me'] }); } });
}
export const useAcademyVenues = (id: string | undefined) => useQuery({ queryKey: ['academy', id, 'venues'], enabled: !!id, queryFn: async () => unwrap(await api.GET('/academies/{academyId}/venues', { params: { path: { academyId: id! } } })) });
export const useAcademyBatches = (id: string | undefined) => useQuery({ queryKey: ['academy', id, 'batches'], enabled: !!id, queryFn: async () => unwrap(await api.GET('/academies/{academyId}/batches', { params: { path: { academyId: id! }, query: { limit: 50 } } })) });
export const useAcademyStudents = (id: string | undefined) => useQuery({ queryKey: ['academy', id, 'students'], enabled: !!id, queryFn: async () => unwrap(await api.GET('/academies/{academyId}/students', { params: { path: { academyId: id! }, query: { limit: 50 } } })) });
export const useAcademyInvites = (id: string | undefined) => useQuery({ queryKey: ['academy', id, 'invites'], enabled: !!id, queryFn: async () => unwrap(await api.GET('/academies/{academyId}/invites', { params: { path: { academyId: id! } } })) });
export const useInviteCoach = () => { const qc = useQueryClient(); return useMutation({ onSuccess: () => { void qc.invalidateQueries({ queryKey: ['academy'] }); }, mutationFn: async (v: { academyId: string; phone: string }) => unwrap(await api.POST('/academies/{academyId}/invites', { params: { path: { academyId: v.academyId } }, body: { phone: v.phone } })) }) }; 
export function useRemoveCoach() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { academyId: string; coachId: string }) => unwrap(await api.DELETE('/academies/{academyId}/coaches/{coachId}', { params: { path: v } })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['academy'] }); } });
}
export const useCoachInvites = () => { const a = useAuthed(); return useQuery({ queryKey: ['coach', 'academy-invites'], enabled: a, retry: false, queryFn: async () => unwrap(await api.GET('/coach/academy-invites')) }); };
export function useRespondInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; accept: boolean }) => v.accept
      ? unwrap(await api.POST('/coach/academy-invites/{inviteId}/accept', { params: { path: { inviteId: v.id } } }))
      : unwrap(await api.POST('/coach/academy-invites/{inviteId}/decline', { params: { path: { inviteId: v.id } } })),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['coach'] }); void qc.invalidateQueries({ queryKey: ['me'] }); },
  });
}
export const thisMonthIst = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 7);
export const validPhone = (p: string) => /^[6-9]\d{9}$/.test(p);
