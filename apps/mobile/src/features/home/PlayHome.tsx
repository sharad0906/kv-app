import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Card, Pill, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { gamesLabel, hoursLeft, sideName, type Match } from '../play/util';
import { MatchScoreCard } from '../play/MatchScoreCard';

/** Live card: the shared scorecard with the live testID. */
export const LiveCard = ({ m, width }: { m: Match; width: number }) => <MatchScoreCard m={m} width={width} testID="live-card" onPress={() => router.push(`/match/${m.id}/live` as never)} />;

/** "Live now" carousel: wide cards (~85% of the screen) with the next one peeking; hidden when none. */
export function LiveNowStrip({ items }: { items: Match[] }) {
  const { t } = useTranslation(); const { width } = useWindowDimensions(); const w = Math.round(Math.min(width, 520) * 0.85); if (!items.length) return null;
  return (
    <View style={{ gap: 8 }} testID="live-strip">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="h2">{t('play.liveStrip')}</Text>
        <Pressable onPress={() => router.push('/match/live-now')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="sm" weight={700} color={colors.primary}>{t('play.seeAll')}</Text></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={w + 10} decelerationRate="fast" contentContainerStyle={{ gap: 10, paddingRight: 16 }}>
        {items.map((m) => <LiveCard key={m.id} m={m} width={w} />)}
      </ScrollView>
    </View>
  );
}

/** Home "Confirm result" card for matches awaiting my confirmation. */
export function ConfirmResultCard({ items }: { items: Match[] }) {
  const { t } = useTranslation(); const m = items[0]; if (!m) return null; const hrs = hoursLeft(m.deadlineAt);
  return (
    <Card style={{ gap: 6, backgroundColor: colors.accentSoft, borderColor: colors.accent }} testID="confirm-card">
      <Text weight={800}>{t('play.needsConfirm')}{items.length > 1 ? ` (${items.length})` : ''}</Text>
      <Text variant="sm">{t('play.needsConfirmBody', { a: sideName(m.slots, 1), b: sideName(m.slots, 2), score: gamesLabel(m.games) })}</Text>
      {hrs ? <Text variant="xs" color={colors.muted}>{t('play.hoursLeft', { n: hrs })}</Text> : null}
      <Button compact variant="accent" title={t('play.review')} onPress={() => router.push(`/match/${m.id}/confirm` as never)} />
    </Card>
  );
}

/** Player rating tile: separate from the coach Progress score (D-80). */
export function PlayerRatingTile({ career }: { career: Schemas['PlayerCareer'] }) {
  const { t } = useTranslation();
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityLabel={`${t('play.tile')} ${career.rating}`} testID="player-rating-tile">
      <View style={{ flex: 1 }}>
        <Text variant="label" weight={600} color={colors.muted}>{t('play.tile')}</Text>
        <Text size={30} weight={800} color={colors.primary}>{career.rating}</Text>
        <Text variant="label" color={colors.muted}>{t('play.tileSub', { n: career.ratedMatches })}{career.provisional ? ` · ${t('play.tileProv')}` : ''}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}><Text variant="label" color={colors.muted}>{t('play.statsFor')}</Text><Text weight={800}>{Math.round((career.winRate ?? 0) * 100)}%</Text></View>
    </Card>
  );
}

/** Home card: selectors asked to contact me (or my child). */
export function ContactRequestCard({ count }: { count: number }) {
  const { t } = useTranslation(); if (!count) return null;
  return (
    <Card style={{ gap: 6 }} testID="contact-card">
      <Text weight={800}>{t('sel.title')} ({count})</Text><Text variant="sm" color={colors.muted}>{t('sel.pending', { n: count })}</Text>
      <Button compact variant="secondary" title={t('play.review')} onPress={() => router.push('/match/contact-requests')} />
    </Card>
  );
}
