/** Rotation lineup (spec V2): positions 1-6, 1 = right back (serves). Court drawn from the net: front row 4-3-2, back row 5-6-1. */
export const FRONT_ROW = [4, 3, 2] as const; export const BACK_ROW = [5, 6, 1] as const; export const POSITIONS = [1, 2, 3, 4, 5, 6] as const;
/** position -> slotNo of the roster entry (CC-33). */
export type Lineup = Record<number, number | undefined>;
export type Starter = { slotNo: number; label: string; role?: string | null };
/** Clockwise rotation after a side-out: the player at 2 moves to 1, 3 to 2, 4 to 3, 5 to 4, 6 to 5, 1 to 6. Used only for the preview. */
export const rotate = (l: Lineup): Lineup => ({ 1: l[2], 2: l[3], 3: l[4], 4: l[5], 5: l[6], 6: l[1] });
export const assign = (l: Lineup, pos: number, slotNo: number): Lineup => { const n: Lineup = { ...l }; for (const p of POSITIONS) if (n[p] === slotNo) n[p] = undefined; n[pos] = slotNo; return n; };
export const clear = (l: Lineup, pos: number): Lineup => ({ ...l, [pos]: undefined });
export const filled = (l: Lineup) => POSITIONS.filter((p) => !!l[p]).length;
export const lineupComplete = (l: Lineup) => filled(l) === 6 && new Set(POSITIONS.map((p) => l[p])).size === 6;
/** Starters not yet placed (the libero is never placed in the six). */
export const unplaced = (l: Lineup, starters: Starter[]) => starters.filter((s) => s.role !== 'LIBERO' && !POSITIONS.some((p) => l[p] === s.slotNo));
/** PUT /matches/{id}/lineup body: positions[] ordered 1..6, {position, slotNo}. */
export const lineupBody = (setNo: number, side: 1 | 2, l: Lineup) => ({ setNo, side, positions: POSITIONS.map((p) => ({ position: p, slotNo: l[p]! })) });
/** Existing lineup (positions[]) back into a map. */
export const fromPositions = (ps?: { position?: number; slotNo?: number }[] | null): Lineup => Object.fromEntries((ps ?? []).filter((p) => p.position).map((p) => [p.position!, p.slotNo]));
