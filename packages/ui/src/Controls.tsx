import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, fonts } from '@kv/theme';
import { Text } from './Text';
import { Icon } from './Icon';

export function SegmentedControl<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={s.tabs} accessibilityRole="tablist">
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityLabel={o.label} accessibilityState={{ selected: o.value === value }}
          style={[s.tab, o.value === value && s.tabOn]}>
          <Text variant="sm" weight={o.value === value ? 700 : 600} color={o.value === value ? colors.ink : colors.muted}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} hitSlop={10}
      style={[s.toggle, { backgroundColor: value ? colors.primary : colors.border, alignItems: value ? 'flex-end' : 'flex-start' }]}>
      <View style={s.knob} />
    </Pressable>
  );
}

export function Radio({ selected, onPress, label }: { selected: boolean; onPress?: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ selected }} hitSlop={12}
      style={[s.radio, selected && { borderWidth: 6, borderColor: colors.primary }]} />
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable onPress={() => onChange(!checked)} accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} hitSlop={12}
      style={[s.check, checked ? { backgroundColor: colors.primary } : { borderWidth: 2, borderColor: colors.border }]}>
      {checked ? <Icon name="check" size={14} color={colors.onBrand} /> : null}
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string; prefix?: string };
export const Field = forwardRef<ComponentRef<typeof TextInput>, FieldProps>(function Field({ label, error, prefix, style, onFocus, onBlur, ...rest }, ref) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <View style={[s.field, focus && { borderColor: colors.focus }, !!error && { borderColor: colors.danger }]}>
        <Text variant="label" color={colors.muted}>{label}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {prefix ? <Text weight={600}>{prefix}</Text> : null}
          <TextInput ref={ref} accessibilityLabel={label} placeholderTextColor={colors.muted} maxFontSizeMultiplier={1.3}
            style={[{ flex: 1, fontFamily: fonts[600], fontSize: 14, color: colors.ink, paddingVertical: 2, minHeight: 24 }, style]}
            onFocus={(e) => { setFocus(true); onFocus?.(e); }} onBlur={(e) => { setFocus(false); onBlur?.(e); }} {...rest} />
        </View>
      </View>
      {error ? <Text variant="xs" color={colors.danger} accessibilityRole="alert">{error}</Text> : null}
    </View>
  );
});

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: colors.segment, borderRadius: radius.lg, padding: 4, gap: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, borderRadius: radius.md },
  tabOn: { backgroundColor: colors.card, shadowColor: '#0F172A', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  toggle: { width: 40, height: 24, borderRadius: 99, padding: 3, justifyContent: 'center' },
  knob: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.card },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border },
  check: { width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  field: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 },
});
