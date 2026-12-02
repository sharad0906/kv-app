import { Pressable, View } from 'react-native';
import { colors, radius } from '@kv/theme';
import { Text } from '@kv/ui';
import { addMinutes } from '../lib/time';

/** Accessible time picker: HH:MM with 15-minute steppers (no native picker dependency). */
export function TimeField({ label, value, onChange, step = 15 }: { label: string; value: string; onChange: (v: string) => void; step?: number }) {
  const btn = (txt: string, delta: number, a11y: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={() => onChange(addMinutes(value, delta))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Text weight={800} size={18} color={colors.primary}>{txt}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, borderRadius: radius.md, paddingLeft: 14 }}>
      <View><Text variant="label" color={colors.muted}>{label}</Text><Text weight={600} accessibilityLabel={`${label} ${value}`}>{value}</Text></View>
      <View style={{ flexDirection: 'row' }}>{btn('−', -step, `${label} −${step}`)}{btn('+', step, `${label} +${step}`)}</View>
    </View>
  );
}
