import { render, screen } from '@testing-library/react-native';
import Fixture from '../app/tournament/[id]/fixture';

let mockRounds: unknown[] = [];
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), canGoBack: () => true, back: jest.fn() }, useLocalSearchParams: () => ({ id: 'c1', category: 'SINGLES' }) }));
jest.mock('../src/api/competitions', () => ({ useFixture: () => ({ isLoading: false, isError: false, data: { fixtureType: 'KNOCKOUT', category: 'SINGLES', rounds: mockRounds } }) }));
const m = (id: string) => ({ id, status: 'SCHEDULED', slots: [], games: [] });
const round = (n: number, name: string, k: number) => ({ roundNo: n, name, matches: Array.from({ length: k }, (_, i) => m(`${n}-${i}`)) });

test('two rounds fit side by side: no round chips, final card marked', async () => {
  mockRounds = [round(1, 'Semi-finals', 2), round(2, 'Final', 1)];
  await render(<Fixture />);
  expect(screen.getAllByTestId('fx-match')).toHaveLength(2); expect(screen.getAllByTestId('fx-final')).toHaveLength(1);
  expect(screen.queryByLabelText('Quarter-finals')).toBeNull();
});
test('three rounds on a phone: round chips let you jump to the final', async () => {
  jest.spyOn(require('react-native'), 'useWindowDimensions').mockReturnValue({ width: 375, height: 812, scale: 2, fontScale: 1 });
  mockRounds = [round(1, 'Quarter-finals', 4), round(2, 'Semi-finals', 2), round(3, 'Final', 1)];
  await render(<Fixture />);
  expect(screen.getByLabelText('Final')).toBeTruthy(); expect(screen.getByLabelText('Quarter-finals')).toBeTruthy();
  expect(screen.getAllByTestId('fx-round')).toHaveLength(3);
});
