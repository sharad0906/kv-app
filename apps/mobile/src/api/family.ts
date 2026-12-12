import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';

export const usePlayers = () => {
  const authed = useAuth((s) => !!s.tokens);
  return useQuery({ queryKey: ['players'], enabled: authed, queryFn: async () => unwrap(await api.GET('/players')) });
};
/** Add sports to a player profile (PUT /players/{id}/sports/{code}); refreshes players and me. */
export function useAddPlayerSports(playerId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (codes: string[]) => {
      for (const c of codes) unwrap(await api.PUT('/players/{playerId}/sports/{sportCode}', { params: { path: { playerId: playerId!, sportCode: c as never } }, body: { sportCode: c as never } }));
    },
    onSettled: () => { void qc.invalidateQueries({ queryKey: ['players'] }); void qc.invalidateQueries({ queryKey: ['me'] }); },
  });
}
/** Remove a sport from a player profile (history kept). 409 SPORT_IN_USE when an active batch or trial exists. */
export function useRemovePlayerSport(playerId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => unwrap(await api.DELETE('/players/{playerId}/sports/{sportCode}', { params: { path: { playerId: playerId!, sportCode: code as never } } })),
    onSettled: () => { void qc.invalidateQueries({ queryKey: ['players'] }); void qc.invalidateQueries({ queryKey: ['me'] }); },
  });
}
export function useCreateChild() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (b: Schemas['PlayerCreate']) => unwrap(await api.POST('/players', { body: b })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['players'] }); void qc.invalidateQueries({ queryKey: ['me'] }); } });
}
export const CONSENT_TEXT_VERSION = '2026-12-01';
export function useGrantConsents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { playerId: string; consents: { type: Schemas['ConsentType']; granted: boolean }[] }) =>
      unwrap(await api.POST('/players/{playerId}/consents', { params: { path: { playerId: v.playerId } }, body: { textVersion: CONSENT_TEXT_VERSION, consents: v.consents } })),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['players'] }); },
  });
}
export function useStartKyc() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async () => unwrap(await api.POST('/me/kyc')), onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }) });
}
