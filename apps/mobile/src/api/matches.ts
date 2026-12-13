import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { liveToWatch } from '../features/play/util';

const id = (matchId: string) => ({ params: { path: { id: matchId } } });
const SPORT = (s?: string) => s as never;

export const useMatch = (matchId?: string, poll = false) => useQuery({ queryKey: ['match', matchId], enabled: !!matchId, refetchInterval: poll ? 5000 : false, queryFn: async () => unwrap(await api.GET('/matches/{id}', id(matchId!))) });
export const useMatchLive = (matchId?: string, poll = true) => useQuery({ queryKey: ['match-live', matchId], enabled: !!matchId, refetchInterval: poll ? 3000 : false, queryFn: async () => unwrap(await api.GET('/matches/{id}/live', id(matchId!))) });

export function useMyMatches(status?: Schemas['MatchStatus'], enabled = true) {
  return useInfiniteQuery({ queryKey: ['matches', status ?? 'all'], enabled, initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/matches', { params: { query: { status, cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined });
}
export const useLiveMatches = (limit = 10) => useQuery({ queryKey: ['matches-live', limit], refetchInterval: 20000, queryFn: async () => unwrap(await api.GET('/matches/live', { params: { query: { limit } } })) });

export const useMatchPlayerSearch = (q: string, sportCode?: string) => useQuery({ queryKey: ['match-search', q, sportCode], enabled: q.trim().length >= 2, queryFn: async () => unwrap(await api.GET('/match-players/search', { params: { query: { q: q.trim(), sportCode: SPORT(sportCode) } } })) });
export const useRecentOpponents = (sportCode?: string) => useQuery({ queryKey: ['match-recent', sportCode], queryFn: async () => unwrap(await api.GET('/match-players/recent', { params: { query: { sportCode: SPORT(sportCode) } } })) });
export const useInvitePreview = (token?: string) => useQuery({ queryKey: ['match-invite', token], enabled: !!token, retry: false, queryFn: async () => unwrap(await api.GET('/match-invites/{token}', { params: { path: { token: token! } } })) });

export function useCommentary(matchId: string | undefined, after: number, locale: 'en' | 'hi', enabled: boolean) {
  return useQuery({ queryKey: ['match-commentary', matchId, locale, after], enabled: !!matchId && enabled, refetchInterval: 3000,
    queryFn: async () => unwrap(await api.GET('/matches/{id}/commentary', { params: { path: { id: matchId! }, query: { after, locale } } })) });
}

/** Invalidate everything a match change touches. */
function useRefresh() {
  const qc = useQueryClient();
  return (matchId?: string) => { for (const k of ['matches', 'matches-live', 'match-live', 'career']) void qc.invalidateQueries({ queryKey: [k] }); if (matchId) void qc.invalidateQueries({ queryKey: ['match', matchId] }); };
}

export function useCreateMatch() {
  const done = useRefresh();
  return useMutation({ mutationFn: async (b: Schemas['MatchCreate']) => unwrap(await api.POST('/matches', { body: b })), onSuccess: (m) => done(m.id) });
}
/** VB-FE-04: PUT /matches/{id}/lineup (volleyball rotation). Not in the yaml until CC-31+, so the call is untyped. */
export function useSetLineup(matchId: string) {
  const done = useRefresh();
  return useMutation({ mutationFn: async (b: { setNo: number; side: 1 | 2; positions: { position: number; slotNo: number }[] }) => unwrap(await (api as unknown as { PUT: (u: string, o: unknown) => Promise<never> }).PUT('/matches/{id}/lineup', { params: { path: { id: matchId } }, body: b })), onSuccess: () => done(matchId) });
}
/** VB-FE-10..12 calls not in the yaml until CC-35+: untyped POSTs that return the fresh MatchLive. */
const vbPost = async (matchId: string, path: 'touches' | 'timeouts' | 'substitutions', body: unknown) => unwrap(await (api as unknown as { POST: (u: string, o: unknown) => Promise<never> }).POST(`/matches/{id}/${path}`, { params: { path: { id: matchId } }, body })) as Schemas['MatchLive'];
export function useMatchAction(matchId: string) {
  const done = useRefresh(); const qc = useQueryClient();
  const setLive = (l: Schemas['MatchLive']) => qc.setQueryData(['match-live', matchId], l);
  const o = { onSuccess: () => done(matchId) };
  return {
    start: useMutation({ mutationFn: async () => unwrap(await api.POST('/matches/{id}/start', id(matchId))), onSuccess: (l) => { setLive(l); done(matchId); } }),
    rally: useMutation({ mutationFn: async (b: Schemas['RallyCreate'] | Record<string, unknown>) => unwrap(await api.POST('/matches/{id}/rallies', { ...id(matchId), body: b as Schemas['RallyCreate'] })), onSuccess: setLive }),
    touch: useMutation({ mutationFn: async (b: { type: 'DIG' | 'SET'; sideNo: 1 | 2; slotNo: number }) => vbPost(matchId, 'touches', b), onSuccess: setLive }),
    timeout: useMutation({ mutationFn: async (side: 1 | 2) => vbPost(matchId, 'timeouts', { sideNo: side }), onSuccess: setLive }),
    substitute: useMutation({ mutationFn: async (b: { sideNo: 1 | 2; outSlotNo: number; inSlotNo: number }) => vbPost(matchId, 'substitutions', b), onSuccess: setLive }),
    undo: useMutation({ mutationFn: async (n: number) => unwrap(await api.DELETE('/matches/{id}/rallies', { params: { path: { id: matchId }, query: { count: n } } })), onSuccess: setLive }),
    editRally: useMutation({ mutationFn: async (v: { rallyId: string; body: Schemas['RallyPatch'] }) => unwrap(await api.PATCH('/matches/{id}/rallies/{rallyId}', { params: { path: { id: matchId, rallyId: v.rallyId } }, body: v.body })), onSuccess: setLive }),
    setVisibility: useMutation({ mutationFn: async (visibility: Schemas['MatchPatch']['visibility']) => unwrap(await api.PATCH('/matches/{id}', { ...id(matchId), body: { visibility } })), ...o }),
    publicConsent: useMutation({ mutationFn: async (allow: boolean) => unwrap(await api.PUT('/matches/{id}/public-consent', { ...id(matchId), body: { allow } })), ...o }),
    submit: useMutation({ mutationFn: async (b: Schemas['MatchSubmit']) => unwrap(await api.POST('/matches/{id}/submit', { ...id(matchId), body: b })), ...o }),
    confirm: useMutation({ mutationFn: async () => unwrap(await api.POST('/matches/{id}/confirm', id(matchId))), ...o }),
    dispute: useMutation({ mutationFn: async (reason: string) => unwrap(await api.POST('/matches/{id}/dispute', { ...id(matchId), body: { reason } })), ...o }),
    accept: useMutation({ mutationFn: async (b: Schemas['MatchInviteAccept']) => unwrap(await api.POST('/matches/{id}/invites/accept', { ...id(matchId), body: b })), ...o }),
    decline: useMutation({ mutationFn: async (b: Schemas['MatchInviteAccept']) => unwrap(await api.POST('/matches/{id}/invites/decline', { ...id(matchId), body: b })), ...o }),
  };
}

export const useCareer = (playerId?: string, sportCode?: string) => useQuery({ queryKey: ['career', playerId, sportCode], enabled: !!playerId && !!sportCode, queryFn: async () => unwrap(await api.GET('/players/{id}/career', { params: { path: { id: playerId! }, query: { sportCode: SPORT(sportCode) } } })) });

export const useForm = (playerId?: string, sportCode?: string) => useQuery({ queryKey: ['form', playerId, sportCode], enabled: !!playerId && !!sportCode, queryFn: async () => unwrap(await api.GET('/players/{id}/form', { params: { path: { id: playerId! }, query: { sportCode: SPORT(sportCode) } } })) });
export const useH2H = (playerId?: string, sportCode?: string, vsPlayerId?: string, enabled = true) => useQuery({ queryKey: ['h2h', playerId, sportCode, vsPlayerId], enabled: !!playerId && !!sportCode && enabled, retry: false,
  queryFn: async () => unwrap(await api.GET('/players/{id}/h2h', { params: { path: { id: playerId! }, query: { sportCode: SPORT(sportCode), vsPlayerId } } })) });

/** Scorer by phone (CC-18): 404 means no such user. */
export async function lookupUserByPhone(phone: string) { return unwrap(await api.GET('/users/lookup', { params: { query: { phone } } })); }

export function useFollowUser(userId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (on: boolean) => (on ? unwrap(await api.POST('/users/{id}/follow', { params: { path: { id: userId! } } })) : unwrap(await api.DELETE('/users/{id}/follow', { params: { path: { id: userId! } } }))), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['follows'] }); } });
}

/** Live matches to watch: my own (playing, scoring, created) are left out. */
export function useLiveToWatch(limit = 10) {
  const live = useLiveMatches(limit); const mine = useMyMatches('LIVE');
  const mineIds = (mine.data?.pages ?? []).flatMap((p) => p.items ?? []).map((m) => m.id!);
  return { items: liveToWatch(live.data?.items, mineIds), isLoading: live.isLoading };
}
