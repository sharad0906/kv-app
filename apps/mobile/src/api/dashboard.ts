import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';

export const useCoachDashboard = (sportCode?: string) => useQuery({ queryKey: ['coach', 'dashboard', sportCode ?? null], queryFn: async () => unwrap(await api.GET('/coach/dashboard', { params: { query: { sportCode: sportCode as never } } })), refetchInterval: 60_000 });
export type StudentFilters = { sportCode?: string; batchId?: string; status?: 'ACTIVE' | 'RENEWAL_DUE' | 'LAPSED' | 'TRIAL' };
export function useCoachStudents(f: StudentFilters) {
  return useInfiniteQuery({
    queryKey: ['coach', 'students', f], initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/coach/students', { params: { query: { ...f, sportCode: f.sportCode as never, cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export const useEarnings = (month: string) => useQuery({ queryKey: ['coach', 'earnings', month], queryFn: async () => unwrap(await api.GET('/coach/earnings', { params: { query: { month } } })) });
export function usePayouts() {
  return useInfiniteQuery({
    queryKey: ['coach', 'payouts'], initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/coach/payouts', { params: { query: { cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export type CoachStudent = Schemas['CoachStudent'];
