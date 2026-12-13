import type { Schemas } from '@kv/api-client';

type Cat = Schemas['MatchCategory']; type BCat = Exclude<Cat, 'TEAM'>; type Status = Schemas['CompetitionStatus'];
export const CATEGORIES: BCat[] = ['SINGLES', 'DOUBLES', 'MIXED_DOUBLES'];
export const catLabel = (c?: string) => ({ SINGLES: 'Singles', DOUBLES: 'Doubles', MIXED_DOUBLES: 'Mixed doubles', TEAM: 'Teams' } as Record<string, string>)[c ?? ''] ?? c ?? '';

export type CatForm = { on: boolean; fixtureType: Schemas['FixtureType']; format: Schemas['MatchFormat']; pointsPerGame: 11 | 15 | 21; deuce: boolean; maxEntries: string };
/** Volleyball team tournament (V6). Shapes assumed until CC-40+: category TEAM, fixtureType KNOCKOUT|ROUND_ROBIN|POOLS_KNOCKOUT, groupCount, advancePerGroup, teamSize, liberoEnabled. */
export type VbForm = { fixtureType: 'KNOCKOUT' | 'ROUND_ROBIN' | 'POOLS_KNOCKOUT'; setsToWin: 2 | 3; teamSize: string; liberoEnabled: boolean; maxEntries: string; groupCount: string; advancePerGroup: string };
export const emptyVb = (): VbForm => ({ fixtureType: 'POOLS_KNOCKOUT', setsToWin: 3, teamSize: '6', liberoEnabled: true, maxEntries: '6', groupCount: '2', advancePerGroup: '2' });
export type CompForm = { vb: VbForm; sportCode: string; name: string; description: string; venueName: string; startsOn: string; endsOn: string; funCommentary: boolean; cats: Record<BCat, CatForm> };
export const emptyCat = (on = false): CatForm => ({ on, fixtureType: 'KNOCKOUT', format: 'BEST_OF_3', pointsPerGame: 21, deuce: true, maxEntries: '' });
export const emptyForm = (): CompForm => ({ vb: emptyVb(), sportCode: 'BADMINTON', name: '', description: '', venueName: '', startsOn: '', endsOn: '', funCommentary: false, cats: { SINGLES: emptyCat(true), DOUBLES: emptyCat(), MIXED_DOUBLES: emptyCat() } });

/** D-172: sports a tournament can be created for = Sport.scoringEnabled. Until the API sends the flag (CC-31) only BADMINTON scores. */
export function scoringSports<T extends { code: string; scoringEnabled?: boolean | null }>(all: T[] | undefined): T[] {
  const list = all ?? []; const flagged = list.some((s) => s.scoringEnabled !== undefined && s.scoringEnabled !== null);
  return list.filter((s) => (flagged ? s.scoringEnabled === true : s.code === 'BADMINTON'));
}
/** The builder for a sport: badminton categories, or volleyball team entries (VB-FE-32). */
export const builderReady = (sportCode: string) => sportCode === 'BADMINTON' || sportCode === 'VOLLEYBALL';
export const isVb = (sportCode: string) => sportCode === 'VOLLEYBALL';

/** Validate the builder form and build POST /competitions (badminton only in Phase 2). */
export function buildCompetition(f: CompForm): { body?: Schemas['CompetitionCreate']; error?: string } {
  const name = f.name.trim(); if (name.length < 3) return { error: 'Name needs at least 3 characters' };
  if (f.sportCode === 'VOLLEYBALL') return buildVbCompetition(f, name);
  const cats = CATEGORIES.filter((c) => f.cats[c].on); if (!cats.length) return { error: 'Choose at least one category' };
  if (f.startsOn && f.endsOn && f.endsOn < f.startsOn) return { error: 'End date is before the start date' };
  for (const c of cats) { const m = f.cats[c].maxEntries.trim(); if (m && !(Number.isInteger(Number(m)) && Number(m) >= 2)) return { error: `${catLabel(c)}: max entries must be 2 or more` }; }
  return { body: {
    name, sportCode: f.sportCode as never, funCommentary: f.funCommentary,
    ...(f.description.trim() ? { description: f.description.trim() } : {}), ...(f.venueName.trim() ? { venueName: f.venueName.trim() } : {}), ...(f.startsOn ? { startsOn: f.startsOn } : {}), ...(f.endsOn ? { endsOn: f.endsOn } : {}),
    categories: cats.map((c) => ({ category: c, fixtureType: f.cats[c].fixtureType, format: f.cats[c].format, pointsPerGame: f.cats[c].pointsPerGame, deuce: f.cats[c].deuce, ...(f.cats[c].maxEntries.trim() ? { maxEntries: Number(f.cats[c].maxEntries) } : {}) })),
  } };
}

/** POST /competitions for volleyball: one TEAM category, 25 points, best of 3 or 5, pools need 2+ groups with enough teams for each. */
function buildVbCompetition(f: CompForm, name: string): { body?: Schemas['CompetitionCreate']; error?: string } {
  const v = f.vb; const int = (x: string) => (x.trim() !== '' && Number.isInteger(Number(x)) ? Number(x) : NaN);
  if (f.startsOn && f.endsOn && f.endsOn < f.startsOn) return { error: 'End date is before the start date' };
  const size = int(v.teamSize); if (!(size >= 1 && size <= 9)) return { error: 'Team size must be 1 to 9' };
  const max = v.maxEntries.trim() ? int(v.maxEntries) : NaN; if (v.maxEntries.trim() && !(max >= 2)) return { error: 'Max teams must be 2 or more' };
  let pools = {} as Record<string, number>;
  if (v.fixtureType === 'POOLS_KNOCKOUT') {
    const g = int(v.groupCount), a = int(v.advancePerGroup); if (!(g >= 2 && g <= 8)) return { error: 'Pools: 2 to 8 groups' }; if (!(a >= 1)) return { error: 'Teams advancing per pool must be 1 or more' };
    if (Number.isFinite(max) && max < g * Math.max(2, a)) return { error: 'Max teams is too few for these pools' }; pools = { groupCount: g, advancePerGroup: a };
  }
  return { body: { name, sportCode: 'VOLLEYBALL' as never, funCommentary: f.funCommentary,
    ...(f.description.trim() ? { description: f.description.trim() } : {}), ...(f.venueName.trim() ? { venueName: f.venueName.trim() } : {}), ...(f.startsOn ? { startsOn: f.startsOn } : {}), ...(f.endsOn ? { endsOn: f.endsOn } : {}),
    categories: [{ category: 'TEAM', fixtureType: v.fixtureType as never, format: v.setsToWin === 3 ? 'BEST_OF_5' : 'BEST_OF_3', pointsPerGame: 25 as never, deuce: true, ...(Number.isFinite(max) ? { maxEntries: max } : {}), teamSize: size, liberoEnabled: v.liberoEnabled, ...pools } as never] } };
}

/** Status flow DRAFT > ENTRIES_OPEN > ENTRIES_CLOSED > LIVE > COMPLETED. */
export const NEXT: Partial<Record<Status, { to: Status; label: string }>> = {
  DRAFT: { to: 'ENTRIES_OPEN', label: 'Open entries' }, ENTRIES_OPEN: { to: 'ENTRIES_CLOSED', label: 'Close entries' }, ENTRIES_CLOSED: { to: 'LIVE', label: 'Start tournament' }, LIVE: { to: 'COMPLETED', label: 'Mark completed' },
};
export const canCancel = (s: Status) => s !== 'COMPLETED' && s !== 'CANCELLED';
/** Fixture can be drawn once entries are closed, with at least two confirmed entries and none drawn yet. */
export function canGenerate(status: Status, cat: { fixtureGenerated?: boolean }, confirmedEntries: number): boolean { return status === 'ENTRIES_CLOSED' && !cat.fixtureGenerated && confirmedEntries >= 2; }
export const confirmedCount = (entries: Schemas['CompetitionEntry'][] | undefined, cat: Cat) => (entries ?? []).filter((e) => e.category === cat && e.status === 'CONFIRMED').length;

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
/** Scorer user ids pasted as text: unique uuids only. */
export const parseIds = (text: string): string[] => [...new Set((text.match(UUID) ?? []).map((x) => x.toLowerCase()))];

export const resolveBody = (action: 'CONFIRM' | 'VOID', note: string): Schemas['MatchResolve'] => ({ action, ...(note.trim() ? { note: note.trim() } : {}) });
export const scoreLine = (m: Pick<Schemas['Match'], 'games'>) => (m.games ?? []).map((g) => `${g.side1}-${g.side2}`).join(' ');
export const sideNames = (m: Pick<Schemas['Match'], 'slots'>, side: 1 | 2) => (m.slots ?? []).filter((s) => s.sideNo === side).map((s) => s.displayName || s.initials || 'TBD').join(' / ') || 'TBD';

export type SelFilters = { sportCode: string; state: string; ageBand: string; gender: string; minRating: string; minWinRate: string; minMatches: string };
export const emptyFilters = (): SelFilters => ({ sportCode: 'BADMINTON', state: '', ageBand: '', gender: '', minRating: '', minWinRate: '', minMatches: '' });
/** GET /selector/players query: only filled filters; win rate typed as a percentage. */
export function selectorQuery(f: SelFilters) {
  const num = (s: string) => (s.trim() !== '' && Number.isFinite(Number(s)) ? Number(s) : undefined);
  const wr = num(f.minWinRate);
  return { sportCode: f.sportCode as never, ...(f.state.trim() ? { state: f.state.trim() } : {}), ...(f.ageBand ? { ageBand: f.ageBand as never } : {}), ...(f.gender ? { gender: f.gender as never } : {}),
    ...(num(f.minRating) != null ? { minRating: num(f.minRating) } : {}), ...(wr != null ? { minWinRate: wr > 1 ? wr / 100 : wr } : {}), ...(num(f.minMatches) != null ? { minMatches: num(f.minMatches) } : {}), limit: 25 };
}
export const formDots = (f?: string[]) => (f ?? []).join(' ');

export const contactLabel = (s?: string) => ({ NONE: 'Not requested', REQUESTED: 'Requested', ACCEPTED: 'Accepted', DECLINED: 'Declined' } as Record<string, string>)[s ?? 'NONE'] ?? 'Not requested';
/** A request can be sent when none is open or accepted (declined may be retried later by the server rules). */
export const canRequestContact = (s?: string) => !s || s === 'NONE';

/** Add a scorer once (by user id). */
export const addScorer = (list: { id: string; name: string }[], u: { id: string; name: string }) => (list.some((x) => x.id === u.id) ? list : [...list, u]);

/** Volleyball entry: team name, roster under it. Badminton entries list their players. */
export const entryName = (e: { teamName?: string | null; players?: { displayName?: string }[] }) => e.teamName ?? (e.players ?? []).map((p) => p.displayName).join(' / ');
export const entryRoster = (e: { members?: { displayName?: string | null; role?: string }[] | null }) => (e.members ?? []).map((m) => `${m.displayName ?? '?'}${m.role === 'LIBERO' ? ' (L)' : ''}`).join(', ');
