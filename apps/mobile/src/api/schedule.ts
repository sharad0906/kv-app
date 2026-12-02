import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { uuid } from '../lib/time';
import { ck } from './coach';

export const sk = { schedule: (from: string, to: string, venueId?: string) => ['coach', 'schedule', from, to, venueId ?? null] as const, batches: ['coach', 'batches'] as const, batch: (id: string) => ['batch', id] as const };

export const useSchedule = (from: string, to: string, venueId?: string) =>
  useQuery({ queryKey: sk.schedule(from, to, venueId), queryFn: async () => unwrap(await api.GET('/coach/schedule', { params: { query: { from, to, venueId } } })) });
export const useCoachBatches = () => useQuery({ queryKey: sk.batches, queryFn: async () => unwrap(await api.GET('/coach/batches')) });
export const useBatch = (id?: string) =>
  useQuery({ queryKey: sk.batch(id ?? ''), enabled: !!id && id !== 'new', queryFn: async () => unwrap(await api.GET('/batches/{batchId}', { params: { path: { batchId: id! } } })) });

function useInvalidating<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => { void qc.invalidateQueries({ queryKey: ['coach'] }); void qc.invalidateQueries({ queryKey: ['batch'] }); } });
}
export const useSaveBatch = (id?: string) => useInvalidating(async (b: Schemas['BatchInput']) =>
  unwrap(id && id !== 'new' ? await api.PATCH('/batches/{batchId}', { params: { path: { batchId: id } }, body: b }) : await api.POST('/batches', { body: b })));
export const useBatchStatus = (id: string) => useInvalidating(async (b: { status: 'ACTIVE' | 'PAUSED' | 'CLOSED'; endDate?: string; reason?: string }) =>
  unwrap(await api.POST('/batches/{batchId}/status', { params: { path: { batchId: id } }, body: b })));
export const useCreateSlots = () => useInvalidating(async (b: { sportCode: string; venueId: string; startsAt: string; durationMin: 30 | 45 | 60 | 90; bufferMin?: number; pricePaise: number; repeatWeeklyUntil?: string }) =>
  unwrap(await api.POST('/slots', { body: b })));
export const useTimeOff = () => useInvalidating(async (b: { from: string; to: string; reason: string; venueId?: string }) =>
  unwrap(await api.POST('/coach/time-off', { params: { header: { 'Idempotency-Key': uuid() } }, body: b })));
export { ck };
