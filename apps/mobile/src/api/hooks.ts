import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';

export const qk = { me: ['me'] as const, sports: (cityId?: string) => ['sports', cityId ?? null] as const, cities: ['cities'] as const };

export function useMe() {
  const authed = useAuth((s) => !!s.tokens);
  return useQuery({ queryKey: qk.me, enabled: authed, queryFn: async () => unwrap(await api.GET('/me')) });
}
export function useCities() {
  return useQuery({ queryKey: qk.cities, queryFn: async () => unwrap(await api.GET('/cities')), staleTime: 3600_000 });
}
export function useSports(cityId?: string) {
  return useQuery({ queryKey: qk.sports(cityId), queryFn: async () => unwrap(await api.GET('/sports', { params: { query: { cityId } } })) });
}
export function useSendOtp() {
  return useMutation({ mutationFn: async (phone: string) => unwrap(await api.POST('/auth/otp', { body: { phone } })) });
}
export function useVerifyOtp() {
  return useMutation({
    mutationFn: async (v: { phone: string; otp: string }) => unwrap(await api.POST('/auth/verify', { body: v })),
    onSuccess: (t) => useAuth.getState().setTokens({ accessToken: t.accessToken, refreshToken: t.refreshToken }),
  });
}
export function useAddRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (b: { role: Schemas['Role']; selfPlayer?: Schemas['PlayerCreate']; playerOnly?: boolean }) => unwrap(await api.POST('/me/roles', { body: b })),
    onSuccess: (me) => qc.setQueryData(qk.me, me),
  });
}
export function useSaveSports() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { sportCodes: string[]; cityId?: string }) => {
      if (v.cityId) unwrap(await api.PATCH('/me', { body: { cityId: v.cityId } }));
      return unwrap(await api.PUT('/me/sports', { body: { sportCodes: v.sportCodes } }));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.me }),
  });
}
export function useRequestSport() {
  return useMutation({ mutationFn: async (b: { sportName: string; cityId?: string }) => unwrap(await api.POST('/sport-requests', { body: b })) });
}
export function useLogout() {
  const qc = useQueryClient();
  return async () => { try { await api.POST('/auth/logout'); } catch { /* ignore */ } await useAuth.getState().setTokens(null); qc.clear(); };
}
