import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, size } from '@kv/theme';
import { Text } from './Text';
import { Icon, sportIcon, type IconName } from './Icon';

export function Chip({ label, active, onPress, icon, disabled, tag }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName; disabled?: boolean; tag?: string }) {
  return (
    <Pressable onPress={disabled ? undefined : onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={tag ? `${label}, ${tag}` : label} accessibilityState={{ selected: !!active, disabled: !!disabled }} hitSlop={{ top: 5, bottom: 5 }}
      style={[styles.chip, active && styles.on, disabled && { opacity: 0.55, backgroundColor: colors.subtle }]}>
      {icon ? <Icon name={icon} size={16} color={active ? colors.onBrand : colors.ink} /> : null}<Text variant="sm" weight={600} color={active ? colors.onBrand : colors.ink}>{label}</Text>
      {tag ? <View style={{ backgroundColor: colors.warningSoft, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}><Text variant="label" weight={800} color={colors.warningText}>{tag}</Text></View> : null}
    </Pressable>
  );
}
/** Sport selector chip with a sport colour dot; colour always from /sports. */
export function SportChip({ label, color, active, onPress, code }: { label: string; color?: string; active?: boolean; onPress?: () => void; code?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active }} hitSlop={{ top: 6, bottom: 6 }}
      style={[styles.sp, active && styles.spOn]}>
      {code ? <Icon name={sportIcon(code)} size={14} color={active ? colors.onBrand : color ?? colors.ink} /> : color ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
      <Text variant="xs" weight={700} color={active ? colors.onBrand : colors.ink}>{label}</Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  chip: { height: size.chip, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, justifyContent: 'center' },
  on: { backgroundColor: colors.primary, borderColor: colors.primary },
  sp: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  spOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
