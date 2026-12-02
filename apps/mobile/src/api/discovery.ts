import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { track } from '../lib/analytics';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { uuid } from '../lib/time';

export type SearchFilters = {
  sportCode?: string; radiusKm: 2 | 5 | 10 | 20; q: string; level?: Schemas['Level']; age?: number; gender?: Schemas['BatchGender'];
  timeOfDay?: 'MORNING' | 'AFTERNOON' | 'EVENING'; days?: 'WEEKDAYS' | 'WEEKEND'; venueType?: string; mode?: 'BATCH' | 'ONE_ON_ONE';
  feeMaxRupees?: number; minRating4: boolean; trialOnly: boolean; sort: 'RELEVANCE' | 'DISTANCE' | 'FEE_ASC' | 'RATING';
};
export const defaultFilters = (): SearchFilters => ({ radiusKm: 10, q: '', minRating4: false, trialOnly: false, sort: 'DISTANCE' });

/** Filters -> query params (verified-only is implicit server-side; rupees -> paise) */
export function buildSearchQuery(f: SearchFilters, lat: number, lng: number) {
  return {
    lat, lng, radiusKm: f.radiusKm, sort: f.sort, limit: 20,
    ...(f.sportCode ? { sportCode: f.sportCode } : {}), ...(f.q.trim() ? { q: f.q.trim() } : {}), ...(f.level ? { level: f.level } : {}),
    ...(f.age != null ? { age: f.age } : {}), ...(f.gender ? { gender: f.gender } : {}), ...(f.timeOfDay ? { timeOfDay: f.timeOfDay } : {}),
    ...(f.days ? { days: f.days } : {}), ...(f.venueType ? { venueType: f.venueType } : {}), ...(f.mode ? { mode: f.mode } : {}),
    ...(f.feeMaxRupees ? { feeMaxPaise: f.feeMaxRupees * 100 } : {}), ...(f.minRating4 ? { minRating: 4 } : {}), ...(f.trialOnly ? { trialOnly: true } : {}),
  };
}
export function useSearchCoaches(f: SearchFilters, lat?: number, lng?: number) {
  return useInfiniteQuery({
    queryKey: ['search', f, lat, lng], enabled: lat != null && lng != null, initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/search/coaches', { params: { query: { ...buildSearchQuery(f, lat!, lng!), cursor: pageParam } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export const useCoachPublic = (id?: string) => useQuery({ queryKey: ['coach', id], enabled: !!id, queryFn: async () => unwrap(await api.GET('/coaches/{coachId}', { params: { path: { coachId: id! } } })) });
export const usePublicBatches = (id?: string, sportCode?: string) =>
  useQuery({ queryKey: ['coach', id, 'batches', sportCode], enabled: !!id, queryFn: async () => unwrap(await api.GET('/coaches/{coachId}/batches', { params: { path: { coachId: id! }, query: { sportCode } } })) });
export const useCoachSlots = (id: string | undefined, sportCode: string | undefined, from: string, to: string) =>
  useQuery({ queryKey: ['coach', id, 'slots', sportCode, from, to], enabled: !!id && !!sportCode, queryFn: async () => unwrap(await api.GET('/coaches/{coachId}/slots', { params: { path: { coachId: id! }, query: { sportCode: sportCode!, from, to } } })) });
export const useCoachReviews = (id?: string, sportCode?: string, limit = 3) =>
  useQuery({ queryKey: ['coach', id, 'reviews', sportCode, limit], enabled: !!id, queryFn: async () => unwrap(await api.GET('/coaches/{coachId}/reviews', { params: { path: { coachId: id! }, query: { sportCode, limit } } })) });
export const useBatchSessions = (batchId: string | undefined, from: string, to: string) =>
  useQuery({ queryKey: ['batch', batchId, 'sessions', from, to], enabled: !!batchId, queryFn: async () => unwrap(await api.GET('/batches/{batchId}/sessions', { params: { path: { batchId: batchId! }, query: { from, to } } })) });

export function useToggleFavourite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { coachId: string; on: boolean }) =>
      v.on ? unwrap(await api.PUT('/me/favourites/{coachId}', { params: { path: { coachId: v.coachId } }, body: {} })) : unwrap(await api.DELETE('/me/favourites/{coachId}', { params: { path: { coachId: v.coachId } } })),
    onSuccess: (_d, v) => { if (v.on) track('coach_saved'); void qc.invalidateQueries({ queryKey: ['coach', v.coachId] }); void qc.invalidateQueries({ queryKey: ['favourites'] }); },
  });
}
export const useCreateBooking = () => useMutation({
  mutationFn: async (b: { type: 'TRIAL' | 'ONE_ON_ONE'; playerId: string; sessionId?: string; slotId?: string }) =>
    unwrap(await api.POST('/bookings', { params: { header: { 'Idempotency-Key': uuid() } }, body: b })),
});
