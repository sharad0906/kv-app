/** D-172: "Which sport?" lists sports with Sport.scoringEnabled. Until the API sends the flag (CC-31) only BADMINTON scores, so nothing changes. */
type S = { code: string; name?: string | null; scoringEnabled?: boolean | null };
export const FALLBACK_SCORING = ['BADMINTON'];
export function scoringSports<T extends S>(all: T[] | undefined): T[] {
  const list = all ?? []; const flagged = list.some((s) => s.scoringEnabled !== undefined && s.scoringEnabled !== null);
  return list.filter((s) => (flagged ? s.scoringEnabled === true : FALLBACK_SCORING.includes(s.code)));
}
/** D-173 default: enrolled, then played, then chosen sports; first one that can score; else the first scoring sport. */
export function defaultScoringSport(codes: string[], pref: { enrolled?: string[]; played?: string[]; chosen?: string[] }): string | undefined {
  for (const c of [...(pref.enrolled ?? []), ...(pref.played ?? []), ...(pref.chosen ?? [])]) if (codes.includes(c)) return c;
  return codes[0];
}
/** The user's own sports in the same order, no duplicates (used for the "Your sport" highlight and switcher order). */
export const mySportOrder = (pref: { enrolled?: string[]; played?: string[]; chosen?: string[] }): string[] => [...new Set([...(pref.enrolled ?? []), ...(pref.played ?? []), ...(pref.chosen ?? [])])];
/** Put the user's sports first, keeping their order; others keep theirs. */
export const mineFirst = (codes: string[], mine: string[]): string[] => [...mine.filter((c) => codes.includes(c)), ...codes.filter((c) => !mine.includes(c))];
