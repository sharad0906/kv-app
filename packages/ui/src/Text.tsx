import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts, fontSize, type FontWeight } from '@kv/theme';

export type TextVariant = 'display' | 'h1' | 'h2' | 'body' | 'sm' | 'xs' | 'label';
const variants: Record<TextVariant, { size: number; weight: FontWeight; lh?: number }> = {
  display: { size: fontSize.display, weight: 800, lh: 1.2 },
  h1: { size: fontSize.h1, weight: 800, lh: 1.2 },
  h2: { size: fontSize.h2, weight: 700 },
  body: { size: fontSize.base, weight: 500 },
  sm: { size: fontSize.md, weight: 500 },
  xs: { size: fontSize.sm, weight: 500 },
  label: { size: fontSize.xs, weight: 600 },
};
export type KVTextProps = TextProps & { variant?: TextVariant; weight?: FontWeight; color?: string; size?: number };

/** All text goes through here: Plus Jakarta Sans, token sizes, scales with dynamic type up to 130%. */
export function Text({ variant = 'body', weight, color = colors.ink, size, style, ...rest }: KVTextProps) {
  const v = variants[variant];
  const fs = size ?? v.size;
  const s: TextStyle = { fontFamily: fonts[weight ?? v.weight], fontSize: fs, color, ...(v.lh ? { lineHeight: Math.round(fs * v.lh) } : {}) };
  return <RNText maxFontSizeMultiplier={1.3} style={[s, style]} {...rest} />;
}
