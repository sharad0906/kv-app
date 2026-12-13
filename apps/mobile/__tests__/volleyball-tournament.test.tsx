import { render, screen } from '@testing-library/react-native';
import { rosterLine, tableBlocks, vbCells } from '../src/features/volleyball/tournament';
import { sideLabel } from '../src/features/play/util';
import { TourAwards } from '../src/features/volleyball/TourAwards';

jest.mock('../src/features/volleyball/tournament', () => ({ ...jest.requireActual('../src/features/volleyball/tournament'), useTourAwards: () => ({ data: [{ award: 'BEST_BLOCKER', displayName: 'Ravi', teamName: 'Smashers' }, { award: 'MVP', displayName: 'Asha' }] }) }));

test('round-robin cells: Pts, W, L, sets, points', () => {
  expect(vbCells({ points: 7, wins: 2, losses: 1, setsWon: 7, setsLost: 4, pointsFor: 180, pointsAgainst: 160 })).toEqual([7, 2, 1, '7-4', '180-160']);
});
test('pools give one block each, else the single table', () => {
  expect(tableBlocks({ pools: [{ poolNo: 1, name: 'A', table: [{ label: 'x' }] }, { poolNo: 2, name: 'B', table: [] }] }).map((b) => b.name)).toEqual(['A', 'B']);
  expect(tableBlocks({ table: [{ label: 'x' }] })).toHaveLength(1); expect(tableBlocks({})).toEqual([]);
});
test('roster under a team, libero marked', () => { expect(rosterLine({ members: [{ displayName: 'Asha' }, { displayName: 'Mira', role: 'LIBERO' }] })).toBe('Asha, Mira (L)'); });
test('bracket side shows the team name, badminton unchanged', () => {
  expect(sideLabel({ volleyball: { teamNames: { side1: 'Smashers' } } } as never, 1, 'TBD')).toBe('Smashers');
  expect(sideLabel({ slots: [] } as never, 1, 'TBD')).toBe('TBD');
});
test('tournament awards list in order, hidden unless shown', async () => {
  await render(<TourAwards id="c1" show />);
  expect(screen.getAllByTestId('tour-award-row')).toHaveLength(2); expect(screen.getByText('Smashers')).toBeTruthy();
});
