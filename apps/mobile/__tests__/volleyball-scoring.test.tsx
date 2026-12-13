import { fireEvent, render, screen } from '@testing-library/react-native';
import { VB_ACTIONS, actionBody, chainCredit, chainLabel, inChoices, outChoices, subBody, subsLeft, timeoutState, vbSlots, type VbLive } from '../src/features/volleyball/scoring';
import { VbDetailed } from '../src/features/volleyball/VbDetailed';
import { VbPanel } from '../src/features/volleyball/VbPanel';
import { sideNameM, cardRows } from '../src/features/play/util';
import { membersToTeamBody, teamToMembers } from '../src/features/volleyball/teams';

const raw = [
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ slotNo: n, sideNo: 1, displayName: `A${n}`, role: 'STARTER', playingPosition: n === 2 ? 'SETTER' : null })),
  { slotNo: 7, sideNo: 1, displayName: 'ABench', role: 'BENCH' }, { slotNo: 8, sideNo: 1, displayName: 'ALibero', role: 'LIBERO' },
  ...[11, 12, 13, 14, 15, 16].map((n) => ({ slotNo: n, sideNo: 2, displayName: `B${n}`, role: 'STARTER' })),
];
const slots = vbSlots(raw);
const vb: VbLive = { setNo: 1, servingSlotNo: 1, onCourt: { side1: [1, 2, 3, 4, 5, 6].map((n) => ({ slotNo: n, position: n })), side2: [11, 12, 13, 14, 15, 16].map((n, i) => ({ slotNo: n, position: i + 1 })) }, timeouts: { side1: 2, side2: 1 }, subs: { side1: 6 }, touches: [{ type: 'DIG', slotNo: 5 }, { type: 'SET', slotNo: 2 }] };

test('action bodies: winning actions score for the actor, errors for the other side', () => {
  const a = actionBody(VB_ACTIONS.find((x) => x.code === 'KILL')!, slots[0]!); expect(a).toMatchObject({ pointWinnerSide: 1, vbAction: 'KILL', actorSlotNo: 1 });
  expect(actionBody(VB_ACTIONS.find((x) => x.code === 'ATTACK_ERROR')!, slots[0]!, { quality: 'OK' })).toMatchObject({ pointWinnerSide: 2, receptionQuality: 'OK' });
});
test('rally chain: dig then set gives assist and dig defaults for the kill; label reads left to right', () => {
  expect(chainCredit(vb.touches, slots, 1)).toEqual({ assist: 2, dig: 5 }); expect(chainCredit(vb.touches, slots, 2)).toEqual({ assist: undefined, dig: undefined });
  expect(chainLabel(vb.touches, slots, (ty) => ty.toLowerCase())).toBe('A5 dig → A2 set');
});
test('timeouts: a 3rd is blocked in detailed and only warned in quick', () => {
  expect(timeoutState(vb, 1, true)).toBe('BLOCKED'); expect(timeoutState(vb, 1, false)).toBe('WARN'); expect(timeoutState(vb, 2, true)).toBe('OK');
});
test('libero swap: back row only; libero out goes back for a starter; swaps do not use the sub limit', () => {
  expect(outChoices(slots, vb, 1, 'LIBERO').map((s) => s.slotNo)).toEqual([1, 5, 6]);
  expect(inChoices(slots, vb, 1, 'LIBERO', slots.find((s) => s.slotNo === 5)).map((s) => s.slotNo)).toEqual([8]);
  const withLib: VbLive = { ...vb, onCourt: { ...vb.onCourt, side1: [{ slotNo: 8, position: 5 }, ...[1, 2, 3, 4, 6].map((n) => ({ slotNo: n, position: n })) ] } };
  expect(outChoices(slots, withLib, 1, 'LIBERO').map((s) => s.slotNo)).toEqual([8]); expect(inChoices(slots, withLib, 1, 'LIBERO', slots.find((s) => s.slotNo === 8)).map((s) => s.slotNo)).toEqual([5, 7]);
  expect(subsLeft(vb, 1, 6)).toBe(0); expect(subsLeft(vb, 2, 6)).toBe(6); expect(subBody(1, 'LIBERO', 5, 8)).toEqual({ side: 1, outSlotNo: 5, inSlotNo: 8, isLibero: true });
});
test('team names label volleyball sides; badminton keeps the players', () => {
  const m = { slots: [{ sideNo: 1, displayName: 'Asha' }, { sideNo: 2, displayName: 'Ravi' }], volleyball: { teamNames: { side1: 'Spikers', side2: null } } } as never;
  expect(sideNameM(m, 1)).toBe('Spikers'); expect(sideNameM(m, 2)).toBe('Ravi');
  expect(cardRows({ ...(m as object), status: 'LIVE', games: [], gamesWon: {} } as never)[0].name).toBe('Spikers');
});
test('positions travel with team members (D-182)', () => {
  const team = { members: [{ role: 'STARTER', playerId: 'p1', displayName: 'Asha', playingPosition: 'SETTER', order: 0 }] } as never;
  const ms = teamToMembers(team, 1); expect(ms[0]!.position).toBe('SETTER');
  expect(membersToTeamBody('T', 'VOLLEYBALL', ms).members[0]).toMatchObject({ playingPosition: 'SETTER', playerId: 'p1' });
});

test('detailed pad: kill picks the attacker then records with the chain credit; ace uses the server', async () => {
  const onRally = jest.fn(); const onTouch = jest.fn();
  await render(<VbDetailed slots={slots} vb={vb} teamNames={['Spikers', 'Blockers']} busy={false} onRally={onRally} onTouch={onTouch} />);
  await fireEvent.press(screen.getByTestId('vb-ACE')); expect(onRally.mock.calls[0][0]).toMatchObject({ vbAction: 'ACE', actorSlotNo: 1, pointWinnerSide: 1 });
  await fireEvent.press(screen.getByTestId('touch-DIG')); await fireEvent.press(screen.getByLabelText('A5')); expect(onTouch).toHaveBeenCalledWith('DIG', 5);
  await fireEvent.press(screen.getByTestId('vb-KILL')); await fireEvent.press(screen.getByLabelText('A3')); await fireEvent.press(screen.getByTestId('vb-record'));
  expect(onRally.mock.calls[1][0]).toMatchObject({ vbAction: 'KILL', actorSlotNo: 3, assistSlotNo: 2, digSlotNo: 5, pointWinnerSide: 1 });
});
test('panel: scorer timeout and substitution; watcher sees counts only', async () => {
  const act = { timeout: { mutate: jest.fn(), isPending: false }, substitute: { mutate: jest.fn(), isPending: false } };
  await render(<VbPanel slots={slots} vb={vb} teamNames={['Spikers', 'Blockers']} teamSize={6} liberoEnabled detailed act={act} />);
  expect(screen.getByTestId('timeout-1').props.accessibilityState?.disabled).toBe(true);
  await fireEvent.press(screen.getByTestId('timeout-2')); expect(act.timeout.mutate.mock.calls[0][0]).toBe(2);
  expect(screen.getByTestId('court-side-1')).toBeTruthy(); expect(screen.getByTestId('open-sub')).toBeTruthy();
});
test('panel read-only on the live screen shows timeouts used', async () => {
  await render(<VbPanel slots={slots} vb={vb} teamNames={['Spikers', 'Blockers']} teamSize={6} detailed={false} />);
  expect(screen.getByTestId('timeouts-1')).toBeTruthy(); expect(screen.queryByTestId('open-sub')).toBeNull(); expect(screen.queryByTestId('timeout-1')).toBeNull();
});
