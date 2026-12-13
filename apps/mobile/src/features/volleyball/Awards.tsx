import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Card, Pill, Text } from '@kv/ui';
import { AWARD_GLYPH, countLabel, sortAwards, useHighlights, type AwardCount, type Highlight, type MatchAward } from '../../api/awards';

/** Match summary strip: awards of a DETAILED match, or the Quick-mode hint from the API (D-165). */
export function AwardsStrip({ awards, hint }: { awards?: MatchAward[]; hint?: string | null }) {
  const { t } = useTranslation(); const rows = sortAwards(awards);
  if (!rows.length) return hint ? <Text variant="sm" color={colors.muted} testID="awards-quick-hint">{t('vb.quickNoAwards')}</Text> : null;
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
      {rows.map((h, i) => <Text key={h.id ?? i} onPress={h.matchId ? () => router.push(`/match/${h.matchId}` as never) : undefined} accessibilityRole={h.matchId ? 'button' : undefined} testID="highlight-row">{AWARD_GLYPH[h.award]} {h.isMine ? t('play.you') : h.displayName} · <Text weight={700}>{t(`vb.award_${h.award}`)}</Text></Text>)}
    </Card>
  );
}
