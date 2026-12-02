import { useEffect, useRef } from 'react';
import { Animated, View, type ViewStyle } from 'react-native';
import { colors, radius } from '@kv/theme';
import { Text } from './Text';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

export function Skeleton({ width = '100%', height = 16, round = radius.sm, style }: { width?: number | `${number}%`; height?: number; round?: number; style?: ViewStyle }) {
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(o, { toValue: 0.5, duration: 700, useNativeDriver: true })]));
    a.start(); return () => a.stop();
  }, [o]);
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no" style={[{ width, height, borderRadius: round, backgroundColor: colors.segment, opacity: o }, style]} />;
}

export function EmptyState({ title, body, icon = 'search', actionLabel, onAction }: { title: string; body?: string; icon?: IconName; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', gap: 8, padding: 24 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={24} color={colors.primary} /></View>
      <Text variant="h2" style={{ textAlign: 'center' }}>{title}</Text>
      {body ? <Text variant="sm" color={colors.muted} style={{ textAlign: 'center' }}>{body}</Text> : null}
      {actionLabel && onAction ? <Button compact title={actionLabel} onPress={onAction} variant="secondary" /> : null}
    </View>
  );
}

export function ErrorState({ message, retryLabel, onRetry }: { message: string; retryLabel: string; onRetry: () => void }) {
  return (
    <View accessibilityRole="alert" style={{ alignItems: 'center', gap: 12, padding: 24 }}>
      <Text variant="body" weight={600} style={{ textAlign: 'center' }}>{message}</Text>
      <Button compact title={retryLabel} onPress={onRetry} variant="secondary" />
    </View>
  );
}
