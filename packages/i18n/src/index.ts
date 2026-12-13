import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import hi from './hi.json';

export const resources = { en: { translation: en }, hi: { translation: hi } } as const;
export type Lang = 'en' | 'hi';

export function initI18n(lng: Lang = 'en') {
  if (!i18next.isInitialized) {
    void i18next.use(initReactI18next).init({ resources, lng, fallbackLng: 'en', interpolation: { escapeValue: false }, returnNull: false, initAsync: false });
  } else {
    // Hot reload: refresh the bundles so newly added strings resolve instead of showing raw keys.
    (Object.keys(resources) as Lang[]).forEach((l) => i18next.addResourceBundle(l, 'translation', resources[l].translation, true, true));
    if (i18next.language !== lng) void i18next.changeLanguage(lng);
  }
  return i18next;
}

/** Friendly message for a Problem.code (errors.<code>), unknown -> generic */
export function errorMessage(code: string | undefined, t: (k: string) => string = i18next.t.bind(i18next)): string {
  if (code && (en.errors as Record<string, string>)[code]) return t(`errors.${code}`);
  return t('errors.UNKNOWN');
}
export { en, hi, i18next };
