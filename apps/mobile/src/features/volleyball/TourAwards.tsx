import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Card, Text } from '@kv/ui';
import { AWARD_GLYPH, sortAwards } from '../../api/awards';
import { useTourAwards } from './tournament';

/** VB-FE-31 tournament awards (best smasher, blocker, ...). Hidden until the tournament has awards. */
export function TourAwards({ id, show }: { id: string; show: boolean }) {
  const { t } = useTranslation(); const q = useTourAwards(id, show); const rows = sortAwards(q.data);
  if (!show || !rows.length) return null;
  return (
    <View style={{ gap: 8 }} testID="tour-awards"><Text weight={800}>{t('vb.tourAwards')}</Text>
      {rows.map((a) => <Card key={a.award} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }} testID="tour-award-row"><Text size={22}>{AWARD_GLYPH[a.award]}</Text>
        <View style={{ flex: 1 }}><Text variant="label" color={colors.muted}>{t(`vb.award_${a.award}`)}</Text><Text weight={700} numberOfLines={1}>{a.displayName ?? ''}</Text>{a.teamName ? <Text variant="xs" color={colors.muted}>{a.teamName}</Text> : null}</View></Card>)}
    </View>
  );
}
