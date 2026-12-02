import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';

export const ck = { self: ['coach', 'self'] as const, venues: ['coach', 'venues'] as const, venue: (id: string) => ['venue', id] as const };

/** GET /coach/profile; resolves to null when the user has no coach profile yet. */
export function useCoachSelf() {
  const authed = useAuth((s) => !!s.tokens);
  return useQuery({
    queryKey: ck.self, enabled: authed,
    queryFn: async (): Promise<Schemas['CoachSelf'] | null> => {
      const r = await api.GET('/coach/profile');
      if (r.response.status === 404 || r.response.status === 403) return null; // no coach profile yet (API: 403 until COACH role exists)
      return unwrap(r);
    },
  });
}
function useSelfMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  // /me too: creating the coach profile adds the COACH role, which the (coach) route guard reads
  return useMutation({ mutationFn: fn, onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ck.self }), qc.refetchQueries({ queryKey: ['me'] })]) });
}
export const useSaveProfile = (exists: boolean) =>
  useSelfMutation(async (b: Schemas['CoachProfileInput']) => unwrap(exists ? await api.PATCH('/coach/profile', { body: b }) : await api.POST('/coach/profile', { body: b })));
export const usePutCoachSport = () =>
  useSelfMutation(async (v: { code: string; body: Schemas['CoachSportInput'] }) => unwrap(await api.PUT('/coach/sports/{sportCode}', { params: { path: { sportCode: v.code } }, body: v.body })));
export const useDeleteCoachSport = () =>
  useSelfMutation(async (code: string) => unwrap(await api.DELETE('/coach/sports/{sportCode}', { params: { path: { sportCode: code } } })));
export const useSubmitSport = () =>
  useSelfMutation(async (code: string) => unwrap(await api.POST('/coach/sports/{sportCode}/submit', { params: { path: { sportCode: code } } })));
export const useAddCredential = () => useSelfMutation(async (b: Schemas['CredentialInput']) => unwrap(await api.POST('/coach/credentials', { body: b })));
export const useDeleteCredential = () =>
  useSelfMutation(async (id: string) => unwrap(await api.DELETE('/coach/credentials/{credentialId}', { params: { path: { credentialId: id } } })));
export const useStartKyc = () => useSelfMutation(async () => unwrap(await api.POST('/me/kyc')));
export const useSavePayout = () =>
  useSelfMutation(async (b: { method: 'UPI'; upiId: string } | { method: 'BANK'; accountNumber: string; ifsc: string; accountName: string }) =>
    unwrap(await api.PUT('/coach/payout-account', { body: b })));

export function useCoachVenues() {
  return useQuery({ queryKey: ck.venues, queryFn: async () => unwrap(await api.GET('/coach/venues')) });
}
export function useVenue(id?: string) {
  return useQuery({ queryKey: ck.venue(id ?? ''), enabled: !!id && id !== 'new', queryFn: async () => unwrap(await api.GET('/venues/{venueId}', { params: { path: { venueId: id! } } })) });
}
export function useSaveVenue(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (b: Schemas['VenueInput']) =>
      unwrap(id && id !== 'new' ? await api.PATCH('/venues/{venueId}', { params: { path: { venueId: id } }, body: b }) : await api.POST('/venues', { body: b })),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ck.venues }); void qc.invalidateQueries({ queryKey: ck.self }); if (id) void qc.invalidateQueries({ queryKey: ck.venue(id) }); },
  });
}
/** Missing-requirement codes from a 422 submit failure (errors[].field) */
export function missingFromError(e: unknown): string[] {
  return e instanceof ApiError ? (e.problem?.errors ?? []).map((x) => x.field ?? '').filter(Boolean) : [];
}
