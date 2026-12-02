import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors } from '@kv/theme';

/** Whistle-Up mark: a whistle with an upward arrow (D-75). Built from theme tokens. `bare` drops the tile for use on dark surfaces. */
export function LogoMark({ size = 40, bare = false }: { size?: number; bare?: boolean }) {
  const gid = `wu${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityRole="image" accessibilityLabel="Whistle-Up">
      <Defs><LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={colors.primary} /><Stop offset="1" stopColor={colors.navy} /></LinearGradient></Defs>
      {bare ? null : <Rect width={64} height={64} rx={16} fill={`url(#${gid})`} />}
      <Path d="M8.5 36.5 L35 32 V48 L8.5 44.5 Z" fill="#fff" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={38} cy={40} r={13.5} fill="#fff" />
      <Circle cx={38} cy={41} r={4.5} fill={colors.navy} />
      <Rect x={20} y={35.5} width={8} height={3.6} rx={1.4} fill={colors.navy} />
      <Path d="M42 25 L54 13" stroke={colors.accent} strokeWidth={4.5} strokeLinecap="round" />
      <Path d="M45 12.5 H54.5 V22" fill="none" stroke={colors.accent} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M33 25 L37.5 20.5" stroke="#FFB070" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

/** Logo parts for the animated intro: whistle body and arrow are separate so they can move independently. */
export function WhistleGlyph({ size = 120 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path d="M8.5 36.5 L35 32 V48 L8.5 44.5 Z" fill="#fff" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={38} cy={40} r={13.5} fill="#fff" />
      <Circle cx={38} cy={41} r={4.5} fill={colors.primary} />
      <Rect x={20} y={35.5} width={8} height={3.6} rx={1.4} fill={colors.primary} />
    </Svg>
  );
}
export function ArrowGlyph({ size = 120 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path d="M42 25 L54 13" stroke={colors.accent} strokeWidth={4.5} strokeLinecap="round" />
      <Path d="M45 12.5 H54.5 V22" fill="none" stroke={colors.accent} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
