const GLYPH: Record<string, string> = { CRICKET: '🏏', FOOTBALL: '⚽', BADMINTON: '🏸', VOLLEYBALL: '🏐', TENNIS: '🎾', TABLE_TENNIS: '🏓', BASKETBALL: '🏀', PICKLEBALL: '🏓', SWIMMING: '🏊', ATHLETICS: '🏃' };
export const sportGlyph = (code?: string) => (code && GLYPH[code]) || '🏅';
/** Sum of positive skill deltas in the latest assessment, for the rating trend line */
export const skillGain = (scores?: { delta?: number | null }[]) => (scores ?? []).reduce((a, s) => a + Math.max(0, s.delta ?? 0), 0);
