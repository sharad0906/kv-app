import { fireEvent, render, screen } from '@testing-library/react-native';
import { RankingsScreen } from '../src/features/rankings/RankingsScreen';

// New student (owner report 9811923969): Bengaluru, chose Volleyball at onboarding, no enrolments, no matches.
const mockBoard = jest.fn();
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../src/api/hooks', () => ({
  useMe: () => ({ data: { city: { id: 'blr', name: 'Bengaluru', state: 'Karnataka' }, sportCodes: ['VOLLEYBALL'], players: [], playedSports: [] } }),
  useSports: () => ({ data: [{ code: 'FOOTBALL', name: 'Football' }, { code: 'BADMINTON', name: 'Badminton' }, { code: 'VOLLEYBALL', name: 'Volleyball' }] }),
}));
jest.mock('../src/api/rankings', () => ({ useLeaderboard: (s: { type: string; sportCode?: string }) => { mockBoard(s); return { data: { pages: [{ items: [] }] }, isLoading: false, isError: false, refetch: jest.fn() }; } }));

test('a new Volleyball student never sees Football or Badminton, and no raw keys', async () => {
  await render(<RankingsScreen />);
  expect(screen.getByLabelText('Sport: Volleyball')).toBeTruthy(); expect(screen.queryByText(/Football/)).toBeNull();
  expect(screen.getByText('Coach rankings appear once coaches of this sport in your area get reviews.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Players'));
  expect(screen.getByLabelText('Sport: Volleyball')).toBeTruthy(); expect(screen.queryByText(/Badminton$/)).toBeNull();
  expect(screen.queryByText('Volleyball player rankings are coming soon')).toBeNull(); // FE-113: the board replaces the coming-soon state (D-196)
  expect(screen.queryByText(/rank\./)).toBeNull();
  expect(mockBoard).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'PLAYER', sportCode: 'VOLLEYBALL' }));
});
