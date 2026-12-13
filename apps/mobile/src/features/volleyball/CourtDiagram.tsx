import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Text } from '@kv/ui';
import { BACK_ROW, FRONT_ROW, type Lineup } from './lineup';
import { sportColor } from '../../lib/sport';

/** Half court seen from behind the baseline: net on top, front row 4-3-2, back row 5-6-1. Position 1 serves. */
export function CourtDiagram({ lineup, names, selected, onPick, tags, compact }: { lineup: Lineup; names: Record<number, string>; selected?: number | null; onPick?: (pos: number) => void; tags?: Record<number, string>; compact?: boolean }) {
  const { t } = useTranslation(); const accent = sportColor('VOLLEYBALL');
  const cell = (p: number) => {
    const who = lineup[p] ? names[lineup[p]!] ?? '?' : null; const on = selected === p;
    return (
      <Pressable key={p} onPress={() => onPick?.(p)} accessibilityRole="button" accessibilityLabel={t('vb.positionLabel', { n: p, name: who ?? t('vb.empty') })} accessibilityState={{ selected: on }} testID={`pos-${p}`}
        style={{ flex: 1, minHeight: compact ? 56 : 84, borderRadius: 12, borderWidth: on ? 2 : 1, borderColor: on ? accent : colors.border, backgroundColor: who ? colors.primarySoft : colors.card, alignItems: 'center', justifyContent: 'center', padding: 6, gap: 2 }}>
        <Text variant="label" weight={800} color={accent}>{p}{p === 1 ? ` · ${t('vb.serves')}` : ''}{tags?.[p] ? ` · ${tags[p]}` : ''}</Text>
        <Text weight={700} numberOfLines={2} style={{ textAlign: 'center' }} color={who ? colors.ink : colors.muted}>{who ?? '+'}</Text>
      </Pressable>);
  };
  return (
    <View style={{ gap: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 10, backgroundColor: colors.subtle }} testID="court">
      <View style={{ height: 6, borderRadius: 3, backgroundColor: accent }} accessibilityLabel={t('vb.net')} />
      <View style={{ flexDirection: 'row', gap: 6 }}>{FRONT_ROW.map(cell)}</View>
      <View style={{ flexDirection: 'row', gap: 6 }}>{BACK_ROW.map(cell)}</View>
    </View>
  );
}
