import { fireEvent, render, screen } from '@testing-library/react-native';
import { activeMatchGroup, defaultMatchGroup } from '../src/features/persona/matchFilter';
import { PlayingHome } from '../src/features/persona/PlayingHome';

let mockMine: { id: string; status: string }[] = [];
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), canGoBack: () => true, back: jest.fn() } }));
jest.mock('../src/api/matches', () => ({
  useMyMatches: (s?: string) => ({ data: { pages: [{ items: s === 'SUBMITTED' ? [] : mockMine }] } }),
  useLiveToWatch: () => ({ items: [] }), useCareer: () => ({ isLoading: false, data: undefined }),
}));
jest.mock('../src/api/rankings', () => ({ useLeaderboard: () => ({ data: undefined }) }));
jest.mock('../src/api/selector', () => ({ useMyContactRequests: () => ({ data: [] }) }));
jest.mock('../src/features/play/PlayParts', () => { const { Text } = jest.requireActual('react-native'); return { MatchCard: ({ m }: { m: { id: string; status: string } }) => <Text testID="mcard">{`${m.id}:${m.status}`}</Text> }; });

const c = (LIVE: number, SCHEDULED: number, DONE: number) => ({ LIVE, SCHEDULED, DONE });
test('default chip order: Live, then Scheduled, then Completed; none when all empty', () => {
  expect(defaultMatchGroup(c(1, 2, 3))).toBe('LIVE');
  expect(defaultMatchGroup(c(0, 2, 3))).toBe('SCHEDULED');
  expect(defaultMatchGroup(c(0, 0, 3))).toBe('DONE');
  expect(defaultMatchGroup(c(0, 0, 0))).toBeNull();
  expect(activeMatchGroup('DONE', c(1, 0, 2))).toBe('DONE');
  expect(activeMatchGroup('SCHEDULED', c(1, 0, 2))).toBe('LIVE'); // a pick with no matches falls back to the default
});

const home = () => render(<PlayingHome sports={['BADMINTON']} sport="BADMINTON" onSport={jest.fn()} playerId="p1" />);
test('My matches: one chip active, only its cards shown, switch by tapping', async () => {
  mockMine = [{ id: 'a', status: 'SCHEDULED' }, { id: 'b', status: 'CONFIRMED' }, { id: 'c', status: 'SCHEDULED' }];
  await home();
  expect(screen.getByLabelText('Scheduled (2)').props.accessibilityState.selected).toBe(true);
  expect(screen.getByLabelText('Live (0)').props.accessibilityState.disabled).toBe(true);
  expect(screen.getAllByTestId('mcard').map((x) => x.props.children)).toEqual(expect.arrayContaining(['a:SCHEDULED', 'c:SCHEDULED']));
  expect(screen.getAllByTestId('mcard')).toHaveLength(2);
  await fireEvent.press(screen.getByLabelText('Completed (1)'));
  expect(screen.getAllByTestId('mcard').map((x) => x.props.children)).toEqual(['b:CONFIRMED']);
  expect(screen.getByText('See all')).toBeTruthy();
});
test('My matches section is hidden when there are no matches', async () => {
  mockMine = [];
  await home();
  expect(screen.queryByTestId('match-filter')).toBeNull(); expect(screen.queryByText(/My matches/)).toBeNull();
});
