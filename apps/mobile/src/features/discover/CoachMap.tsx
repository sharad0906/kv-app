import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { Icon, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';

/** Web fallback (react-native-maps is native only): pins as a selectable list. */
export function CoachMap({ items, onSelect }: { items: Schemas['CoachCard'][]; center: { lat: number; lng: number }; onSelect: (coachId: string) => void }) {
  const { t } = useTranslation();
  const pins = items.flatMap((c) => (c.venuePins ?? []).map((p) => ({ c, p })));
  return (
    <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: 12, gap: 6 }}>
      <Text variant="xs" weight={600} color={colors.muted}>{t('disc.mapPins', { n: pins.length })}</Text>
      {pins.map(({ c, p }) => (
        <Pressable key={`${c.coachId}-${p.venueId}`} onPress={() => onSelect(c.coachId!)} accessibilityRole="button" accessibilityLabel={`${c.displayName} ${p.lat?.toFixed(3)}, ${p.lng?.toFixed(3)}`} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 }}>
          <Icon name="pin" size={16} color={colors.primary} /><Text variant="sm" weight={600}>{c.displayName}</Text><Text variant="xs" color={colors.muted}>{p.lat?.toFixed(3)}, {p.lng?.toFixed(3)}</Text>
        </Pressable>
      ))}
    </View>
  );
}
