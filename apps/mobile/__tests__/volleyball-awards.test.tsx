import { render, screen } from '@testing-library/react-native';
import { countLabel, sortAwards, toCounts } from '../src/api/awards';
import { AwardBadges, AwardsStrip } from '../src/features/volleyball/Awards';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

test('award helpers: order and count label', () => {
  expect(sortAwards([{ award: 'BEST_SETTER' }, { award: 'MVP' }, { award: 'X' }]).map((a) => a.award)).toEqual(['MVP', 'BEST_SETTER']);
  expect(countLabel('Best defender', 3)).toBe('Best defender ×3'); expect(countLabel('MVP', 1)).toBe('MVP'); expect(toCounts({ MVP: 2 })).toEqual([{ award: 'MVP', count: 2 }]);
});
test('Quick match shows the hint', async () => {
  await render(<AwardsStrip awards={[]} hint="Score in Detailed mode to get awards" />);
  expect(screen.getByText('Score in Detailed mode to get awards')).toBeTruthy();
});
test('Detailed match lists the awards by name', async () => {
  await render(<AwardsStrip awards={[{ award: 'BEST_SMASHER', displayName: 'Asha' }, { award: 'MVP', displayName: 'Ravi' }]} />);
  expect(screen.getAllByTestId('award-row')).toHaveLength(2); expect(screen.getByText('Ravi')).toBeTruthy(); expect(screen.getByText('MVP')).toBeTruthy();
});
test('profile badges carry counts', async () => {
  await render(<AwardBadges counts={[{ award: 'BEST_DEFENDER', count: 3 }, { award: 'MVP', count: 0 }]} />);
  expect(screen.getByText(/Best defender ×3/)).toBeTruthy(); expect(screen.queryByText(/MVP/)).toBeNull();
});
