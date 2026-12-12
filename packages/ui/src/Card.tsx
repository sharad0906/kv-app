import { Pressable, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';
import { colors, radius, space, fontSize } from '@kv/theme';
import { Text } from './Text';

export function Card({ style, onPress, accessibilityLabel, ...rest }: ViewProps & { onPress?: () => void }) {
  if (onPress) return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} testID={rest.testID} style={[styles.card, style as ViewStyle]}>{rest.children}</Pressable>;
  return <View style={[styles.card, style]} {...rest} />;
}

export type PillTone = 'blue' | 'green' | 'orange' | 'yellow';
const tones: Record<PillTone, [string, string]> = {
  blue: [colors.primarySoft, colors.primary], green: [colors.successSoft, colors.success],
  orange: [colors.accentSoft, colors.accent], yellow: [colors.warningSoft, colors.pillYellowText],
};
export function Pill({ label, tone = 'blue' }: { label: string; tone?: PillTone }) {
  return (
    <View style={[styles.pill, { backgroundColor: tones[tone][0] }]}>
      <Text size={fontSize.xs} weight={700} color={tones[tone][1]}>{label}</Text>
    </View>
  );
}

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card style={styles.tile} accessibilityLabel={`${label} ${value}`}>
      <Text size={20} weight={800} color={colors.primary}>{value}</Text>
      <Text variant="xs" weight={700}>{label}</Text>
      {sub ? <Text variant="label" color={colors.muted}>{sub}</Text> : null}
    </Card>
  );
}

/** 8px bar; highlight = accent for the player's highest skill. value 0..max */
export function SkillBar({ label, value, max = 10, highlight, hideValue }: { label: string; value: number; max?: number; highlight?: boolean; hideValue?: boolean }) {
  const pct = Math.max(0, Math.min(1, value / max)) * 100;
  return (
    <View style={styles.skill} accessible accessibilityLabel={`${label} ${value} of ${max}`}>
      <Text variant="sm" weight={600} style={{ width: 110 }} numberOfLines={1}>{label}</Text>
      <View style={styles.track}><View style={{ width: `${pct}%`, height: '100%', borderRadius: 99, backgroundColor: highlight ? colors.accent : colors.primary }} /></View>
      {hideValue ? null : <Text variant="sm" weight={700} style={{ width: 28, textAlign: 'right' }}>{value}</Text>}
    </View>
  );
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: space[16], borderWidth: 1, borderColor: colors.hairline, shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  tile: { flex: 1, padding: space[12], gap: 2 },
  skill: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 8, borderRadius: 99, backgroundColor: colors.border, overflow: 'hidden' },
});
