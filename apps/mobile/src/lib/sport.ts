import type { TFunction } from 'i18next';

/** 'TABLE_TENNIS' -> 'Table tennis' when there is no translation yet. */
export const titleCaseCode = (code: string): string => { const s = code.toLowerCase().replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
/** One place to turn a sport code into text (en and hi via the `sports` group). Never show a raw code. */
export const sportLabel = (code: string | null | undefined, t: TFunction): string => (code ? (t(`sportNames.${code}`, { defaultValue: titleCaseCode(code) }) as string) : '');
