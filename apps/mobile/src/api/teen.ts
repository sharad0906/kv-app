import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { useMe } from './hooks';

export type AgeStatus = 'ADULT' | 'TEEN_PENDING' | 'TEEN_ACTIVE' | 'TEEN_SUSPENDED';
export type TeenMe = { ageStatus?: AgeStatus | null; parentLinked?: boolean };
export type AgeCheckBody = { over18: boolean; dob?: string; firstName?: string; lastName?: string; gender?: Schemas['Gender'] };

/** Age status of the signed-in account (null until /me loads or backend predates CC-42). */
export function useAgeStatus(): AgeStatus | null | undefined {
  const me = useMe();
  return (me.data as TeenMe | undefined)?.ageStatus;
}
export const isTeenStatus = (s?: AgeStatus | null) => s === 'TEEN_PENDING' || s === 'TEEN_ACTIVE' || s === 'TEEN_SUSPENDED';
/** True for any teen session: hides payments, adult chat and selector entry points (U-FE-03, D-206). */
export function useIsTeen(): boolean { return isTeenStatus(useAgeStatus()); }

export function useAgeCheck() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (b: AgeCheckBody) => unwrap(await api.POST('/me/age-check', { body: b })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); } });
}
export function useParentInvite() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (b: { parentPhone: string }) => unwrap(await api.POST('/me/teen/parent-invite', { body: b })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); } });
}
export function useInvite(token?: string) {
  const authed = useAuth((s) => !!s.tokens);
  return useQuery({ queryKey: ['parent-invite', token], enabled: authed && !!token, retry: false, queryFn: async () => unwrap(await api.GET('/parents/invites/{token}', { params: { path: { token: token! } } })) });
}
export function useApproveInvite(token?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (b: { textVersion: string; consents: { type: 'DATA_PROCESSING' | 'LEADERBOARD_PUBLIC' | 'MEDIA_PUBLIC'; granted: boolean }[] }) => unwrap(await api.POST('/parents/invites/{token}/approve', { params: { path: { token: token! } }, body: b })),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); void qc.invalidateQueries({ queryKey: ['players'] }); },
  });
}
export function useClaimLogin() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (token: string) => unwrap(await api.POST('/me/teen/claim-login', { body: { token } })), onSuccess: () => { void qc.invalidateQueries(); } });
}
export function useGiveLogin(playerId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (b: { phone: string }) => unwrap(await api.POST('/players/{playerId}/give-login', { params: { path: { playerId: playerId! } }, body: b })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['players'] }); } });
}
