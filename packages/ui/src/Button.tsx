import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { colors, radius, size } from '@kv/theme';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'light';
type Props = Omit<PressableProps, 'children'> & { title: string; variant?: ButtonVariant; compact?: boolean; loading?: boolean; flex?: boolean; icon?: IconName };
const bg = { primary: colors.primary, accent: colors.accent, secondary: colors.card, light: '#FFFFFF' } as const;
const fg = { primary: colors.onBrand, accent: colors.onBrand, secondary: colors.primary, light: colors.heroNavy } as const;

export function Button({ title, variant = 'primary', compact, loading, disabled, flex, icon, style, ...rest }: Props) {
  const off = disabled || loading;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!off, busy: !!loading }} disabled={off}
      style={(s) => [styles.base, { height: compact ? size.buttonCompact : size.button, backgroundColor: bg[variant], opacity: off ? 0.5 : s.pressed ? 0.85 : 1 },
        variant === 'secondary' && styles.border, flex && { flex: 1 }, typeof style === 'function' ? style(s) : style]} {...rest}>
      {loading ? <ActivityIndicator color={fg[variant]} /> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{icon ? <Icon name={icon} size={18} color={fg[variant]} /> : null}<Text weight={700} size={15} color={fg[variant]}>{title}</Text></View>}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, minWidth: size.tapMin },
  border: { borderWidth: 1, borderColor: colors.border },
});
