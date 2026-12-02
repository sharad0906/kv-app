import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';
import { colors, radius, size } from '@kv/theme';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'accent' | 'secondary';
type Props = Omit<PressableProps, 'children'> & { title: string; variant?: ButtonVariant; compact?: boolean; loading?: boolean; flex?: boolean };
const bg = { primary: colors.primary, accent: colors.accent, secondary: colors.card } as const;
const fg = { primary: colors.onBrand, accent: colors.onBrand, secondary: colors.ink } as const;

export function Button({ title, variant = 'primary', compact, loading, disabled, flex, style, ...rest }: Props) {
  const off = disabled || loading;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!off, busy: !!loading }} disabled={off}
      style={(s) => [styles.base, { height: compact ? size.buttonCompact : size.button, backgroundColor: bg[variant], opacity: off ? 0.5 : s.pressed ? 0.85 : 1 },
        variant === 'secondary' && styles.border, flex && { flex: 1 }, typeof style === 'function' ? style(s) : style]} {...rest}>
      {loading ? <ActivityIndicator color={fg[variant]} /> : <Text weight={700} size={15} color={fg[variant]}>{title}</Text>}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, minWidth: size.tapMin },
  border: { borderWidth: 1, borderColor: colors.border },
});
