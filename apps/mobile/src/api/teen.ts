import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { useMe } from './hooks';

/** CC-42+ endpoints are not in the generated client yet (assumed shapes, see THREAD); calls go through an untyped view of the same client. */
type Loose = { GET(p: string, o?: unknown): Promise<{ data?: unknown; error?: unknown; response: Response }>; POST(p: string, o?: unknown): Promise<{ data?: unknown; error?: unknown; response: Response }> };
const loose = api as unknown as Loose;
const call = async <T,>(r: Promise<{ data?: unknown; error?: unknown; response: Response }>): Promise<T> => unwrap(r as never) as T;

export type AgeStatus = 'ADULT' | 'TEEN_PENDING' | 'TEEN_ACTIVE' | 'TEEN_SUSPENDED';
export type TeenMe = { ageStatus?: AgeStatus | null; parentLinked?: boolean; parentInvite?: { phone: string; expiresAt?: string } | null };
export type ParentInvite = { token: string; teenFirstName: string; teenAge?: number; expiresAt?: string; consentTextVersion?: string; status?: string };
export type TeenInviteBody = { parentPhone: string; firstName: string; lastName: string; gender: string; dob: string };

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
  return useMutation({ mutationFn: (b: { isAdult: boolean }) => call<TeenMe>(loose.POST('/me/age-check', { body: b })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); } });
}
export function useParentInvite() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (b: TeenInviteBody) => call<{ expiresAt?: string }>(loose.POST('/me/teen/parent-invite', { body: b })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); } });
}
export function useInvite(token?: string) {
  const authed = useAuth((s) => !!s.tokens);
  return useQuery({ queryKey: ['parent-invite', token], enabled: authed && !!token, retry: false, queryFn: () => call<ParentInvite>(loose.GET('/parents/invites/{token}', { params: { path: { token } } })) });
}
export function useApproveInvite(token?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { textVersion: string; consents: { type: string; granted: boolean }[] }) => call<unknown>(loose.POST('/parents/invites/{token}/approve', { params: { path: { token } }, body: b })),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); void qc.invalidateQueries({ queryKey: ['players'] }); },
  });
}
export function useGiveLogin(playerId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (b: { phone: string }) => call<unknown>(loose.POST('/players/{playerId}/give-login', { params: { path: { playerId } }, body: b })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['players'] }); } });
}
