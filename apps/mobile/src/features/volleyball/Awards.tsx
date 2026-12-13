import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Card, Pill, Text } from '@kv/ui';
import { AWARD_GLYPH, countLabel, sortAwards, useHighlights, useMatchAwards, type AwardCount, type Highlight, type MatchAward } from '../../api/awards';

/** Match summary strip: the awards of a DETAILED match, or the Quick-mode hint (D-165). */
export function AwardsStrip({ matchId, mode }: { matchId: string; mode?: 'QUICK' | 'DETAILED' }) {
  const { t } = useTranslation(); const q = useMatchAwards(matchId, mode !== 'QUICK');
  if (mode === 'QUICK') return <Text variant="sm" color={colors.muted} testID="awards-quick-hint">{t('vb.quickNoAwards')}</Text>;
  const rows: MatchAward[] = sortAwards(q.data?.awards); if (q.data?.scoringMode === 'QUICK' && !rows.length) return <Text variant="sm" color={colors.muted} testID="awards-quick-hint">{t('vb.quickNoAwards')}</Text>;
  if (!rows.length) return null;
  return (
    <View style={{ gap: 8 }} testID="awards-strip"><Text weight={800}>{t('vb.awards')}</Text>
      {rows.map((a) => <Card key={a.award} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }} testID="award-row"><Text size={22}>{AWARD_GLYPH[a.award]}</Text>
        <View style={{ flex: 1 }}><Text variant="label" color={colors.muted}>{t(`vb.award_${a.award}`)}</Text><Text weight={700} numberOfLines={1}>{a.displayName ?? ''}</Text></View></Card>)}
    </View>
  );
}

/** Profile badges with career counts ("Best defender ×3"). */
export function AwardBadges({ counts }: { counts?: AwardCount[] }) {
  const { t } = useTranslation(); const rows = sortAwards(counts).filter((c) => c.count > 0); if (!rows.length) return null;
  return (
    <Card style={{ gap: 8 }} testID="award-badges"><Text weight={700}>{t('vb.awards')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{rows.map((c) => <Pill key={c.award} tone="yellow" label={`${AWARD_GLYPH[c.award]} ${countLabel(t(`vb.award_${c.award}`), c.count)}`} />)}</View>
    </Card>
  );
}

/** Home: latest awards of me and the players I follow, last 14 days. Hidden when empty or the API has no feed yet. */
export function HighlightsCard() {
  const { t } = useTranslation(); const q = useHighlights(); const rows: Highlight[] = (q.data ?? []).filter((h) => AWARD_GLYPH[h.award]).slice(0, 5); if (!rows.length) return null;
  return (
    <Card style={{ gap: 8 }} testID="highlights-card"><Text variant="h2">{t('vb.highlights')}</Text>
      {rows.map((h, i) => <Text key={h.id ?? i} onPress={h.matchId ? () => router.push(`/match/${h.matchId}` as never) : undefined} accessibilityRole={h.matchId ? 'button' : undefined} testID="highlight-row">{AWARD_GLYPH[h.award]} {h.isMe ? t('play.you') : h.displayName} · <Text weight={700}>{t(`vb.award_${h.award}`)}</Text></Text>)}
    </Card>
  );
}
