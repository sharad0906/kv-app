import { colors, fonts } from '@kv/theme';
import { initI18n, errorMessage } from '@kv/i18n';

test('theme comes from tokens', () => {
  expect(colors.primary).toBe('#1747D1');
  expect(fonts[800]).toBe('PlusJakartaSans_800ExtraBold');
});
test('i18n error mapping', () => {
  initI18n('en');
  expect(errorMessage('SEAT_UNAVAILABLE')).toBe('That batch just filled up.');
  expect(errorMessage('NOPE')).toBe('Something went wrong. Please try again.');
});
