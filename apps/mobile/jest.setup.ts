import { initI18n } from '@kv/i18n';
initI18n('en');
jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context');
  const m = require('react-native-safe-area-context/jest/mock');
  return { ...actual, ...(m.default ?? m) };
});
