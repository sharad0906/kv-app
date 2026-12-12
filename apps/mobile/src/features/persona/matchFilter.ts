/** Home "My matches" filter (owner fix A): single-select, one chip always active. */
export type MatchGroup = 'LIVE' | 'SCHEDULED' | 'DONE';
export const MATCH_GROUPS: MatchGroup[] = ['LIVE', 'SCHEDULED', 'DONE'];
export const matchGroup = (status?: string | null): MatchGroup => (status === 'LIVE' ? 'LIVE' : status === 'SCHEDULED' ? 'SCHEDULED' : 'DONE');

/** Default chip: Live if any, else Scheduled, else Completed; null when all three are empty (hide the section). */
export function defaultMatchGroup(counts: Record<MatchGroup, number>): MatchGroup | null {
  return MATCH_GROUPS.find((g) => counts[g] > 0) ?? null;
}
/** The active chip: the user's pick while it still has matches, else the default. */
export function activeMatchGroup(pick: MatchGroup | undefined, counts: Record<MatchGroup, number>): MatchGroup | null {
  return pick && counts[pick] > 0 ? pick : defaultMatchGroup(counts);
}
