import { getLocales } from 'expo-localization';
import { initI18n, type Lang } from '@kv/i18n';

export function setupI18n() {
  const code = getLocales()[0]?.languageCode;
  return initI18n((code === 'hi' ? 'hi' : 'en') as Lang);
}
export { useTranslation } from 'react-i18next';
