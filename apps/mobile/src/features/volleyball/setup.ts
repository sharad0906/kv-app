/** Volleyball match setup rules (spec V2, D-162/166/168/169). Pure helpers: the screens only render them.
 * Wire shape follows VOLLEYBALL.md V8 until the yaml publishes it (CC-31+); the body is cast at the call site. */
export type Variant = 'INDOOR' | 'BEACH'; export type VbMode = 'ROTATION' | 'FIXED'; export type Role = 'STARTER' | 'BENCH' | 'LIBERO';
export type Member = { sideNo: 1 | 2; role: Role; label: string; playerId?: string; userId?: string | null; invitePhone?: string; inviteName?: string; guestName?: string };
export type VbForm = { variant: Variant; teamSize: number; mode: VbMode; setsToWin: 1 | 2 | 3; pointsPerSet: 15 | 21 | 25; liberoEnabled: boolean };

export const MAX_BENCH = 4; export const TEAM_SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const SETS_TO_WIN = [1, 2, 3] as const; export const bestOf = (setsToWin: number) => setsToWin * 2 - 1;
export const POINTS = [25, 21, 15] as const; export const DECIDING_POINTS = 15;
/** Indoor defaults to 6 and 25 points, beach to 2 and 21 (spec V2). */
export const defaultForm = (variant: Variant = 'INDOOR'): VbForm => ({ variant, teamSize: variant === 'BEACH' ? 2 : 6, mode: variant === 'BEACH' ? 'FIXED' : 'ROTATION', setsToWin: 2, pointsPerSet: variant === 'BEACH' ? 21 : 25, liberoEnabled: false });
/** ROTATION and libero exist only for 6-a-side; any other size is FIXED (D-162, D-169). */
export const canRotate = (n: number) => n === 6;
/** Re-apply the rules after any change so the form can never hold an illegal combination. */
export function settle(f: VbForm): VbForm {
  const mode: VbMode = canRotate(f.teamSize) ? f.mode : 'FIXED';
  return { ...f, teamSize: Math.min(9, Math.max(1, Math.round(f.teamSize))), mode, liberoEnabled: mode === 'ROTATION' && f.liberoEnabled };
}
export const switchVariant = (f: VbForm, variant: Variant): VbForm => settle({ ...defaultForm(variant), setsToWin: f.setsToWin });
/** Substitution cap per set: 6 for 6-a-side, else the team size (D-169). */
export const subLimit = (n: number) => (n === 6 ? 6 : n);
/** D-166: 7-9 per side is unrated. Guests never count (D-168). */
export const unratedReason = (f: VbForm, ms: Member[]): 'SIZE' | 'GUESTS' | null => {
  if (f.teamSize >= 7) return 'SIZE';
  if (f.teamSize > 2) for (const s of [1, 2] as const) if (ms.filter((m) => m.sideNo === s && m.role !== 'BENCH' && !m.guestName).length < 2) return 'GUESTS';
  return null;
};
export const onSide = (ms: Member[], side: 1 | 2, role: Role) => ms.filter((m) => m.sideNo === side && m.role === role);
export const keyOf = (m: Member) => m.playerId ?? m.userId ?? m.invitePhone ?? `guest:${m.guestName}`;
/** Starters still to fill on a side (side 1 already has me). */
export const startersNeeded = (f: VbForm, ms: Member[], side: 1 | 2) => Math.max(0, f.teamSize - (side === 1 ? 1 : 0) - onSide(ms, side, 'STARTER').length);

export function buildVolleyballCreate(f: VbForm, ms: Member[], o: { myPlayerId?: string; fun: boolean; locale?: 'en' | 'hi'; scorerMode: 'SELF' | 'USER'; scorerUserId?: string; scoringMode: 'QUICK' | 'DETAILED'; visibility?: string; inSession?: boolean }): { body?: Record<string, unknown>; error?: 'players' | 'scorer' | 'duplicate' } {
  const s = settle(f);
  if (startersNeeded(s, ms, 1) > 0 || startersNeeded(s, ms, 2) > 0) return { error: 'players' };
  if (o.scorerMode === 'USER' && !o.scorerUserId) return { error: 'scorer' };
  const keys = ms.map(keyOf); if (new Set(keys).size !== keys.length || (o.myPlayerId && keys.includes(o.myPlayerId))) return { error: 'duplicate' };
  const players = ms.filter((m) => (m.role === 'LIBERO' ? s.liberoEnabled : true)).map((m) => ({
    sideNo: m.sideNo, role: m.role,
    ...(m.guestName ? { guest: true, displayName: m.guestName } : o.inSession && m.userId ? { userId: m.userId } : m.playerId ? { playerId: m.playerId } : { invitePhone: m.invitePhone, inviteName: m.inviteName }),
  }));
  return { body: {
    sportCode: 'VOLLEYBALL', category: s.teamSize === 1 ? 'SINGLES' : 'DOUBLES', funCommentary: o.fun, locale: o.locale, myPlayerId: o.myPlayerId, players,
    volleyball: { variant: s.variant, teamSize: s.teamSize, mode: s.mode, setsToWin: s.setsToWin, pointsPerSet: s.pointsPerSet, decidingSetPoints: s.setsToWin === 1 ? s.pointsPerSet : DECIDING_POINTS, liberoEnabled: s.liberoEnabled },
    scorerMode: o.scorerMode, scoringMode: o.scoringMode, ...(o.visibility ? { visibility: o.visibility } : {}), ...(o.scorerMode === 'USER' ? { scorerUserId: o.scorerUserId } : {}),
  } };
}
