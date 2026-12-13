/** Volleyball scoring helpers (spec V3, D-182..185). Pure, so the pads only render them.
 * Wire shape is assumed until CC-35+ lands: rallies {pointWinnerSide, vbAction, actorSlotNo, assistSlotNo?, digSlotNo?, receptionQuality?},
 * POST /matches/{id}/touches {type, slotNo}, POST /timeouts {side}, POST /substitutions {side, outSlotNo, inSlotNo, isLibero},
 * MatchLive.volleyball {setNo, onCourt, servingSlotNo, touches, timeouts, subs}. Slots are addressed by slotNo (guests have no player). */
export type VbAction = 'ACE' | 'SERVICE_ERROR' | 'KILL' | 'BLOCK' | 'ATTACK_ERROR' | 'BALL_HANDLING_ERROR' | 'NET_OR_FAULT' | 'RECEPTION_ERROR';
/** wins: the actor's side takes the point; otherwise the other side does. server: the actor is the server. */
export const VB_ACTIONS: { code: VbAction; wins: boolean; server?: boolean }[] = [
  { code: 'ACE', wins: true, server: true }, { code: 'SERVICE_ERROR', wins: false, server: true }, { code: 'KILL', wins: true }, { code: 'BLOCK', wins: true },
  { code: 'ATTACK_ERROR', wins: false }, { code: 'BALL_HANDLING_ERROR', wins: false }, { code: 'NET_OR_FAULT', wins: false }, { code: 'RECEPTION_ERROR', wins: false },
];
export type TouchType = 'DIG' | 'SET';
export type Quality = 'PERFECT' | 'OK' | 'POOR'; export const QUALITIES: Quality[] = ['PERFECT', 'OK', 'POOR'];
/** Playing positions (D-182), informational; separate from the roster role. */
export const PLAY_POSITIONS = ['SETTER', 'OUTSIDE_HITTER', 'MIDDLE_BLOCKER', 'OPPOSITE', 'DEFENSIVE_SPECIALIST', 'LIBERO'] as const;
export const POS_SHORT: Record<string, string> = { SETTER: 'S', OUTSIDE_HITTER: 'OH', MIDDLE_BLOCKER: 'MB', OPPOSITE: 'OPP', DEFENSIVE_SPECIALIST: 'DS', LIBERO: 'L' };
export type PlayPos = (typeof PLAY_POSITIONS)[number];
export const TIMEOUT_LIMIT = 2; export const BACK_ROW_POS = [1, 5, 6];

export type VbSlot = { slotNo: number; sideNo: 1 | 2; name: string; role: 'STARTER' | 'BENCH' | 'LIBERO'; position?: string | null };
export type OnCourt = { slotNo: number; position?: number | null };
export type Touch = { seq?: number; type: string; slotNo: number };
export type Pair = { side1?: number; side2?: number };
export type VbLive = { setNo?: number; onCourt?: { side1?: OnCourt[]; side2?: OnCourt[] }; servingSlotNo?: number | null; touches?: Touch[]; timeouts?: Pair; subs?: Pair; timeoutLimit?: number };
type Blk = { rotation?: { position: number; slotNo: number }[]; onCourt?: number[]; substitutions?: { used?: number; limit?: number }; timeouts?: { used?: number; max?: number } };
type RawBlock = { setNo?: number; side1?: Blk; side2?: Blk; serving?: { slotNo?: number | null } | null; chain?: { seq?: number; type: string; slotNo: number }[] };
/** CC-36/37 MatchLive.volleyball block normalised to VbLive. */
export function vbOf(live: unknown): VbLive | undefined {
  const b = (live as { volleyball?: RawBlock } | null | undefined)?.volleyball; if (!b) return undefined;
  const oc = (x?: Blk): OnCourt[] => (x?.onCourt ?? []).map((n) => ({ slotNo: n, position: x?.rotation?.find((r) => r.slotNo === n)?.position ?? null }));
  return { setNo: b.setNo, onCourt: { side1: oc(b.side1), side2: oc(b.side2) }, servingSlotNo: b.serving?.slotNo ?? null, touches: b.chain ?? [],
    timeouts: { side1: b.side1?.timeouts?.used ?? 0, side2: b.side2?.timeouts?.used ?? 0 }, timeoutLimit: b.side1?.timeouts?.max, subs: { side1: b.side1?.substitutions?.used ?? 0, side2: b.side2?.substitutions?.used ?? 0 } };
}
type RawSlot = { slotNo?: number; sideNo?: number; displayName?: string | null; initials?: string | null; role?: string | null; position?: string | null };
export const vbSlots = (slots?: RawSlot[] | null): VbSlot[] => (slots ?? []).filter((s) => s.slotNo && s.sideNo).map((s) => ({ slotNo: s.slotNo!, sideNo: s.sideNo as 1 | 2, name: s.displayName || s.initials || '?', role: (s.role as VbSlot['role']) ?? 'STARTER', position: s.position ?? null }));
export const other = (s: 1 | 2): 1 | 2 => (s === 1 ? 2 : 1);
export const onCourtOf = (vb: VbLive | undefined, side: 1 | 2): OnCourt[] => vb?.onCourt?.[`side${side}`] ?? [];
/** Players a picker may offer: on court first (when known), then the rest of the starters; bench and libero only when on court. */
export function pickable(slots: VbSlot[], vb: VbLive | undefined, side: 1 | 2, prefer?: PlayPos): VbSlot[] {
  const on = new Set(onCourtOf(vb, side).map((o) => o.slotNo)); const mine = slots.filter((s) => s.sideNo === side);
  const list = on.size ? mine.filter((s) => on.has(s.slotNo)) : mine.filter((s) => s.role !== 'BENCH');
  return [...list].sort((a, b) => Number(b.position === prefer) - Number(a.position === prefer));
}
/** Body for POST /rallies from an action and the player (actor) it is credited to. */
export function actionBody(a: (typeof VB_ACTIONS)[number], actor: VbSlot, o: { assist?: number; dig?: number; quality?: Quality } = {}) {
  return { pointWinnerSide: a.wins ? actor.sideNo : other(actor.sideNo), action: a.code, actorSlotNo: actor.slotNo, ...(o.assist ? { assistSlotNo: o.assist } : {}), ...(o.dig ? { digSlotNo: o.dig } : {}), ...(o.quality ? { receptionQuality: o.quality } : {}) };
}
/** KILL credit defaults from the chain (D-183): the last SET is the assist, the last DIG the dig, both from the attacker's side. */
export function chainCredit(touches: Touch[] | undefined, slots: VbSlot[], side: 1 | 2): { assist?: number; dig?: number } {
  const mine = (t: Touch) => slots.find((s) => s.slotNo === t.slotNo)?.sideNo === side; const rev = [...(touches ?? [])].reverse().filter(mine);
  return { assist: rev.find((t) => t.type === 'SET')?.slotNo, dig: rev.find((t) => t.type === 'DIG')?.slotNo };
}
/** 'Arjun digs → Meera sets' */
export function chainLabel(touches: Touch[] | undefined, slots: VbSlot[], verb: (type: string) => string): string {
  return (touches ?? []).map((t) => `${slots.find((s) => s.slotNo === t.slotNo)?.name ?? '?'} ${verb(t.type)}`).join(' → ');
}
export const timeoutsUsed = (vb: VbLive | undefined, side: 1 | 2) => vb?.timeouts?.[`side${side}`] ?? 0;
export const timeoutLimit = (vb: VbLive | undefined) => vb?.timeoutLimit ?? TIMEOUT_LIMIT;
/** D-184: a 3rd timeout is refused in DETAILED and only warned in QUICK. */
export const timeoutState = (vb: VbLive | undefined, side: 1 | 2, detailed: boolean): 'OK' | 'WARN' | 'BLOCKED' => (timeoutsUsed(vb, side) < timeoutLimit(vb) ? 'OK' : detailed ? 'BLOCKED' : 'WARN');
export const subLimitOf = (teamSize: number) => (teamSize === 6 ? 6 : teamSize);
export type SubKind = 'SUB' | 'LIBERO';
/** Players that can go out: on court, not the libero (sub) / back row only (libero in) / the libero (libero out). */
export function outChoices(slots: VbSlot[], vb: VbLive | undefined, side: 1 | 2, kind: SubKind): VbSlot[] {
  const oc = onCourtOf(vb, side); const by = (n: number) => slots.find((s) => s.slotNo === n); const libOn = oc.some((o) => by(o.slotNo)?.role === 'LIBERO');
  return oc.filter((o) => {
    const s = by(o.slotNo); if (!s) return false;
    if (kind === 'SUB') return s.role !== 'LIBERO';
    return libOn ? s.role === 'LIBERO' : s.role !== 'LIBERO' && (o.position == null || BACK_ROW_POS.includes(o.position));
  }).map((o) => by(o.slotNo)!);
}
/** Players that can come in: the bench (SUB: no libero), the libero (LIBERO swap in) or a bench player (LIBERO swap out). */
export function inChoices(slots: VbSlot[], vb: VbLive | undefined, side: 1 | 2, kind: SubKind, out?: VbSlot): VbSlot[] {
  const on = new Set(onCourtOf(vb, side).map((o) => o.slotNo)); const off = slots.filter((s) => s.sideNo === side && !on.has(s.slotNo));
  if (kind === 'SUB') return off.filter((s) => s.role !== 'LIBERO');
  return out?.role === 'LIBERO' ? off.filter((s) => s.role !== 'LIBERO') : off.filter((s) => s.role === 'LIBERO');
}
export const subBody = (side: 1 | 2, _kind: SubKind, out: number, inn: number) => ({ sideNo: side, outSlotNo: out, inSlotNo: inn });
/** Libero swaps are free; regular substitutions count against the per-set limit (D-169). */
export const subsLeft = (vb: VbLive | undefined, side: 1 | 2, teamSize: number) => Math.max(0, subLimitOf(teamSize) - (vb?.subs?.[`side${side}`] ?? 0));
