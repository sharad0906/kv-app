import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, size } from '@kv/theme';
import { Text } from './Text';

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active }} hitSlop={{ top: 5, bottom: 5 }}
      style={[styles.chip, active && styles.on]}>
      <Text variant="sm" weight={600} color={active ? colors.onBrand : colors.ink}>{label}</Text>
    </Pressable>
  );
}
/** Sport selector chip with a sport colour dot; colour always from /sports. */
export function SportChip({ label, color, active, onPress }: { label: string; color?: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active }} hitSlop={{ top: 6, bottom: 6 }}
      style={[styles.sp, active && styles.spOn]}>
      {color ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
      <Text variant="xs" weight={700} color={active ? colors.onBrand : colors.ink}>{label}</Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  chip: { height: size.chip, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, justifyContent: 'center' },
  on: { backgroundColor: colors.navy, borderColor: colors.navy },
  sp: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  spOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
