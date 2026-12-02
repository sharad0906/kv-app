import { fireEvent, render, screen } from '@testing-library/react-native';
import { Button, Chip, Checkbox, SegmentedControl, formatINR, formatIST, initials, SkillBar } from '@kv/ui';

test('formatINR uses Indian grouping', () => {
  expect(formatINR(14250000)).toBe('₹1,42,500');
  expect(formatINR(99900)).toBe('₹999');
  expect(formatINR(123456700)).toBe('₹12,34,567');
  expect(formatINR(150050)).toBe('₹1,500.50');
  expect(formatINR(0)).toBe('₹0');
});
test('formatIST converts UTC to IST', () => {
  expect(formatIST('2026-12-02T12:30:00Z')).toBe('Wed, 2 Dec · 6:00 PM');
  expect(formatIST('2026-12-02T18:45:00Z')).toBe('Thu, 3 Dec · 12:15 AM');
});
test('initials', () => { expect(initials('Ravi Kumar')).toBe('RK'); });
test('Button fires press and blocks when disabled/loading', async () => {
  const fn = jest.fn();
  const { rerender } = await render(<Button title="Pay" onPress={fn} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Pay' }));
  expect(fn).toHaveBeenCalledTimes(1);
  await rerender(<Button title="Pay" onPress={fn} loading />);
  await fireEvent.press(screen.getByLabelText('Pay'));
  expect(fn).toHaveBeenCalledTimes(1);
});
test('Chip exposes selected state', async () => {
  await render(<Chip label="Nearby" active />);
  expect(screen.getByLabelText('Nearby').props.accessibilityState.selected).toBe(true);
});
test('Segmented + checkbox call back', async () => {
  const on = jest.fn(); const cb = jest.fn();
  await render(<><SegmentedControl value="a" onChange={on} options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} /><Checkbox label="ok" checked={false} onChange={cb} /></>);
  await fireEvent.press(screen.getByLabelText('B')); expect(on).toHaveBeenCalledWith('b');
  await fireEvent.press(screen.getByLabelText('ok')); expect(cb).toHaveBeenCalledWith(true);
});
test('SkillBar a11y label', async () => { await render(<SkillBar label="Serve" value={8} />); expect(screen.getByLabelText('Serve 8 of 10')).toBeTruthy(); });
