import { tokens } from './tokens';

const c = tokens.color;
export const colors = {
  primary: c.brand.primary, primarySoft: c.brand.primarySoft, navy: c.brand.navy,
  accent: c.brand.accent, accentSoft: c.brand.accentSoft,
  ink: c.text.ink, muted: c.text.muted, onBrand: c.text.onBrand, onNavyMuted: c.text.onNavyMuted,
  bg: c.surface.bg, card: c.surface.card, subtle: c.surface.subtle, segment: c.surface.segment,
  border: c.border.default, focus: c.border.focus,
  success: c.status.success, successSoft: c.status.successSoft, successText: c.status.successText,
  warning: c.status.warning, warningSoft: c.status.warningSoft, warningText: c.status.warningText,
  danger: c.status.danger, dangerSoft: c.status.dangerSoft, star: c.status.star,
  // Pill yellow text is specified as a literal in design-tokens.json (components.Pill.tones.yellow)
  pillYellowText: '#B45309',
  // home redesign (D-100L): dark scoring hero, soft card edge, soft icon chips
  heroNavy: '#1B2A63', heroNavyRaised: '#27387A', heroOnMuted: '#AEB9DD', hairline: '#EAEEF5',
  sheetShadow: 'rgba(15,23,42,0.12)',
  overlay: 'rgba(15,23,42,0.45)',
} as const;

export const space = { 2: 2, 4: 4, 6: 6, 8: 8, 10: 10, 12: 12, 14: 14, 16: 16, 20: 20, 24: 24, 32: 32 } as const;
export const radius = tokens.radius;
export const size = tokens.size;
export const fontSize = tokens.font.size;

/** Plus Jakarta Sans family names as registered by expo-font (see apps/mobile/src/fonts.ts) */
export const fonts = {
  400: 'PlusJakartaSans_400Regular', 500: 'PlusJakartaSans_500Medium', 600: 'PlusJakartaSans_600SemiBold',
  700: 'PlusJakartaSans_700Bold', 800: 'PlusJakartaSans_800ExtraBold',
} as const;
export type FontWeight = keyof typeof fonts;

export const theme = { colors, space, radius, size, fontSize, fonts };
export type Theme = typeof theme;
export { tokens };
