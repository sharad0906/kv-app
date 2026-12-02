import { View } from 'react-native';
import { colors } from '@kv/theme';
import { Card, Pill } from './Card';
import { Avatar } from './Avatar';
import { Text } from './Text';
import { Icon } from './Icon';

export type CoachCardProps = {
  name: string; verified?: boolean; avatarUrl?: string | null; headline?: string; areaLine?: string; rating?: number | null; reviewCount?: number;
  scoreLabel?: string; feeLabel?: string; availabilityLine?: string; availabilityTone?: 'success' | 'warning' | 'info'; onPress?: () => void; a11yLabel?: string;
};
const tone = { success: colors.success, warning: colors.warning, info: colors.primary } as const;

/** S03 coach card (screens.html 03): 56px avatar, name + tick, headline, area, rating/score/fee row, availability line */
export function CoachCard(p: CoachCardProps) {
  return (
    <Card onPress={p.onPress} accessibilityLabel={p.a11yLabel ?? `${p.name}. ${p.headline ?? ''}`} style={{ flexDirection: 'row', gap: 14 }}>
      <Avatar name={p.name} uri={p.avatarUrl} size="lg" />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text weight={700} size={16} numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</Text>
          {p.verified ? <Icon name="badge" size={16} color={colors.primary} /> : null}
        </View>
        {p.headline ? <Text variant="xs" weight={600} color={colors.muted} numberOfLines={2}>{p.headline}</Text> : null}
        {p.areaLine ? <Text variant="xs" color={colors.muted} numberOfLines={1}>{p.areaLine}</Text> : null}
        {p.rating != null || p.scoreLabel || p.feeLabel ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 3 }}>
            {p.rating != null ? <><Text size={13} color={colors.star}>★</Text><Text variant="xs" weight={600}>{p.rating.toFixed(1)}{p.reviewCount != null ? ` (${p.reviewCount})` : ''}</Text></> : null}
            {p.scoreLabel ? <Pill tone="blue" label={p.scoreLabel} /> : null}
            <View style={{ flex: 1 }} />
            {p.feeLabel ? <Text size={13} weight={800}>{p.feeLabel}</Text> : null}
          </View>
        ) : null}
        {p.availabilityLine ? <Text variant="label" weight={600} color={tone[p.availabilityTone ?? 'success']}>{p.availabilityLine}</Text> : null}
      </View>
    </Card>
  );
}
