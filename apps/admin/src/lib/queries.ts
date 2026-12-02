'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from './auth';

export const useSports = () => useQuery({ queryKey: ['sports'], queryFn: async () => unwrap(await api.GET('/sports')) });
export const useCities = () => useQuery({ queryKey: ['cities'], queryFn: async () => unwrap(await api.GET('/cities')), staleTime: 3600_000 });
export function useSaveSport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (s: Schemas['Sport']) => unwrap(await api.PUT('/admin/sports/{sportCode}', { params: { path: { sportCode: s.code } }, body: s })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sports'] }),
  });
}
export const useForceEnable = () => useMutation({
  mutationFn: async (v: { sportCode: string; cityId: string; forceEnabled: boolean }) =>
    unwrap(await api.PUT('/admin/sports/{sportCode}/cities/{cityId}', { params: { path: { sportCode: v.sportCode, cityId: v.cityId } }, body: { forceEnabled: v.forceEnabled } })),
});
export const useSaveConfig = () => useMutation({
  mutationFn: async (v: { key: string; value: unknown }) => unwrap(await api.PUT('/admin/config/{key}', { params: { path: { key: v.key } }, body: { value: v.value } })),
});
