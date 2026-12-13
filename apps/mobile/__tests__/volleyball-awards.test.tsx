import { render, screen } from '@testing-library/react-native';
import { countLabel, sortAwards } from '../src/api/awards';
import { AwardBadges, AwardsStrip } from '../src/features/volleyball/Awards';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
const mockAwards = jest.fn();
jest.mock('../src/api/awards', () => ({ ...jest.requireActual('../src/api/awards'), useMatchAwards: (...a: unknown[]) => mockAwards(...a), useHighlights: () => ({ data: [] }) }));

test('award helpers: order and count label', () => {
  expect(sortAwards([{ award: 'BEST_SETTER' }, { award: 'MVP' }, { award: 'X' }]).map((a) => a.award)).toEqual(['MVP', 'BEST_SETTER']);
  expect(countLabel('Best defender', 3)).toBe('Best defender ×3'); expect(countLabel('MVP', 1)).toBe('MVP');
});
test('Quick match shows the hint and does not fetch awards', async () => {
  mockAwards.mockReturnValue({ data: undefined });
  await render(<AwardsStrip matchId="m1" mode="QUICK" />);
  expect(screen.getByText('Score in Detailed mode to get awards')).toBeTruthy(); expect(mockAwards).toHaveBeenCalledWith('m1', false);
});
test('Detailed match lists the awards by name', async () => {
  mockAwards.mockReturnValue({ data: { scoringMode: 'DETAILED', awards: [{ award: 'BEST_SMASHER', displayName: 'Asha' }, { award: 'MVP', displayName: 'Ravi' }] } });
  await render(<AwardsStrip matchId="m1" mode="DETAILED" />);
  expect(screen.getAllByTestId('award-row')).toHaveLength(2); expect(screen.getByText('Ravi')).toBeTruthy(); expect(screen.getByText('MVP')).toBeTruthy();
});
test('profile badges carry counts', async () => {
  await render(<AwardBadges counts={[{ award: 'BEST_DEFENDER', count: 3 }, { award: 'MVP', count: 0 }]} />);
  expect(screen.getByText(/Best defender ×3/)).toBeTruthy(); expect(screen.queryByText(/MVP/)).toBeNull();
});
