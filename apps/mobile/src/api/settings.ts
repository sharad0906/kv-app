import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';

const useAuthed = () => useAuth((s) => !!s.tokens);
export const useFavourites = () => { const a = useAuthed(); return useQuery({ queryKey: ['coach', 'favourites'], enabled: a, queryFn: async () => unwrap(await api.GET('/me/favourites')) }); };
export const useNotifPrefs = () => { const a = useAuthed(); return useQuery({ queryKey: ['notif-prefs'], enabled: a, queryFn: async () => unwrap(await api.GET('/me/notification-prefs')) }); };
export function useSavePrefs() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (b: Schemas['NotificationPref'][]) => { await api.PUT('/me/notification-prefs', { body: b }); return b; }, onSuccess: () => { void qc.invalidateQueries({ queryKey: ['notif-prefs'] }); } });
}
export const usePlayerConsents = (playerId?: string) => useQuery({ queryKey: ['consents', playerId], enabled: !!playerId, queryFn: async () => unwrap(await api.GET('/players/{playerId}/consents', { params: { path: { playerId: playerId! } } })) });
export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (b: { language?: 'en' | 'hi'; lastActiveRole?: Schemas['Role']; cityId?: string; lat?: number; lng?: number }) => unwrap(await api.PATCH('/me', { body: b })), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); } });
}
export const useDeleteAccount = () => useMutation({ mutationFn: async () => unwrap(await api.DELETE('/me')) });
export type GeoResolve = { cityId?: string | null; cityName?: string | null; distanceKm?: number | null; supported?: boolean };
export const resolveGeo = async (lat: number, lng: number): Promise<GeoResolve> => unwrap(await api.GET('/geo/resolve', { params: { query: { lat, lng } } }));
