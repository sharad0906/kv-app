import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop, Circle } from 'react-native-svg';
import { colors } from '@kv/theme';

/** Brand gradient surface (primary to navy) with soft decorative rings. */
export function GradientBox({ children, style, radius = 24 }: { children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number }) {
  const gid = `hero${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', backgroundColor: colors.navy }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs><LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={colors.primary} /><Stop offset="1" stopColor={colors.navy} /></LinearGradient></Defs>
        <Rect width="100%" height="100%" fill={`url(#${gid})`} />
        <Circle cx="92%" cy="12%" r="70" fill="#fff" opacity={0.07} />
        <Circle cx="80%" cy="95%" r="46" fill={colors.accent} opacity={0.18} />
      </Svg>
      {children}
    </View>
  );
}
