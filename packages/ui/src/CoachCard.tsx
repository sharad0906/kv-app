import { View } from 'react-native';
import { colors } from '@kv/theme';
import { Card, Pill } from './Card';
import { Avatar } from './Avatar';
import { Text } from './Text';
import { Icon } from './Icon';
import { formatINR } from './format';

export type CoachCardProps = {
  name: string; verified?: boolean; avatarUrl?: string | null; sportLabels: string[]; rating?: number; ratingCount?: number;
  distanceLabel?: string; fromPaise?: number; fromSuffix?: string; verifiedLabel?: string; onPress?: () => void;
};
export function CoachCard(p: CoachCardProps) {
  return (
    <Card onPress={p.onPress} accessibilityLabel={`${p.name}, ${p.sportLabels.join(', ')}`} style={{ flexDirection: 'row', gap: 14 }}>
      <Avatar name={p.name} uri={p.avatarUrl} size="lg" />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text weight={700} size={15} numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</Text>
          {p.verified ? <Icon name="badge" size={14} color={colors.primary} /> : null}
        </View>
        <Text variant="xs" color={colors.muted} numberOfLines={1}>{p.sportLabels.join(' · ')}{p.distanceLabel ? ` · ${p.distanceLabel}` : ''}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
          {p.rating != null ? <Text variant="xs" weight={700} color={colors.star}>★ {p.rating.toFixed(1)}{p.ratingCount != null ? ` (${p.ratingCount})` : ''}</Text> : null}
          {p.fromPaise != null ? <Pill tone="orange" label={`${formatINR(p.fromPaise)}${p.fromSuffix ?? ''}`} /> : null}
        </View>
      </View>
    </Card>
  );
}
