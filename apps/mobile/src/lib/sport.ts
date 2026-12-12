import type { TFunction } from 'i18next';

/** 'TABLE_TENNIS' -> 'Table tennis' when there is no translation yet. */
export const titleCaseCode = (code: string): string => { const s = code.toLowerCase().replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
/** One place to turn a sport code into text (en and hi via the `sports` group). Never show a raw code. */
export const sportLabel = (code: string | null | undefined, t: TFunction): string => (code ? (t(`sportNames.${code}`, { defaultValue: titleCaseCode(code) }) as string) : '');

/** API text can carry a raw sport code ("Kerala · VOLLEYBALL"): swap any known code for its label. */
export const sportText = (text: string | null | undefined, t: TFunction): string => (text ?? '').replace(/\b[A-Z]{3,}(?:_[A-Z]+)*\b/g, (w) => (/^(LIVE|UPI|OTP|KYC|INR|GST|PDF|FAQ)$/.test(w) ? w : sportLabel(w, t)));
