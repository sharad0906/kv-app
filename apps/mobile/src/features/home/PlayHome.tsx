import { sportLabel } from '../../lib/sport';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Card, Icon, IconChip, SectionTitle, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { gamesLabel, hoursLeft, sideName, type Match } from '../play/util';
import { MatchScoreCard } from '../play/MatchScoreCard';

/** Live card: the shared scorecard with the live testID. */
export function LiveCard({ m, width }: { m: Match; width: number }) {
  const { t } = useTranslation();
  return <MatchScoreCard m={m} width={width} testID="live-card" watch={t('play.watchLive')} onPress={() => router.push(`/match/${m.id}/live` as never)} />;
}

/** "Live now": full content width like every other Home card; several live matches page with dots (no peeking card). */
export function LiveNowStrip({ items }: { items: Match[] }) {
  const { t } = useTranslation(); const [w, setW] = useState(0); const [i, setI] = useState(0); if (!items.length) return null;
  return (
    <View style={{ gap: 8 }} testID="live-strip" onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}>
      <SectionTitle title={t('play.liveNear')} action={t('play.seeAll')} onAction={() => router.push('/match/live-now')} />
      {(
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEnabled={items.length > 1} testID="live-pager"
          onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / (w || 1)))} style={w ? { width: w } : undefined}>
          {items.map((m) => <LiveCard key={m.id} m={m} width={w || 340} />)}
        </ScrollView>)}
      {items.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }} testID="live-dots" accessibilityLabel={`${i + 1} / ${items.length}`}>
          {items.map((m, k) => <View key={m.id} style={{ width: k === i ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: k === i ? colors.primary : colors.border }} />)}
        </View>) : null}
    </View>
  );
}

/** "Needs your action": one card with a count, holding the confirm-result and contact-request rows. */
export function NeedsActionCard({ children, count }: { children: React.ReactNode; count: number }) {
  const { t } = useTranslation(); if (!count) return null;
  return (
    <View style={{ gap: 10 }} testID="needs-action">
      <SectionTitle title={t('play.needsAction')} count={count} />
      <Card style={{ padding: 0 }}>{children}</Card>
    </View>
  );
}
const rowStyle = { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 } as const;
const Divider = () => <View style={{ height: 1, backgroundColor: colors.hairline, marginHorizontal: 14 }} />;

/** Home "Confirm result" row for matches awaiting my confirmation. */
export function ConfirmResultCard({ items }: { items: Match[] }) {
  const { t } = useTranslation(); const m = items[0]; if (!m) return null; const hrs = hoursLeft(m.deadlineAt);
  return (
    <View style={rowStyle} testID="confirm-card">
      <IconChip icon="check" tone="peach" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight={800}>{t('play.needsConfirm')}{items.length > 1 ? ` (${items.length})` : ''}</Text>
        <Text variant="xs" color={colors.muted} numberOfLines={2}>{t('play.needsConfirmBody', { a: sideName(m.slots, 1), b: sideName(m.slots, 2), score: gamesLabel(m.games) })}</Text>
        {hrs ? <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.accentSoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, marginTop: 2 }}><Icon name="clock" size={12} color={colors.warningText} /><Text variant="label" weight={800} color={colors.warningText}>{t('play.hoursLeft', { n: hrs })}</Text></View> : null}
      </View>
      <Button compact title={t('play.review')} onPress={() => router.push(`/match/${m.id}/confirm` as never)} />
    </View>
  );
}

/** Split card: player rating (left) and win rate with a rankings link (right). Separate from the coach Progress score (D-80). */
export function PlayerRatingTile({ career, sportCode }: { career: Schemas['PlayerCareer']; sportCode?: string }) {
  const { t } = useTranslation();
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'stretch', gap: 14 }} accessibilityLabel={`${t('play.tile')} ${career.rating}`} testID="player-rating-tile">
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text variant="xs" weight={600} color={colors.muted}>{t('play.tile')}</Text>{sportCode ? <View style={{ backgroundColor: colors.primarySoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }} testID="sport-label"><Text variant="label" weight={800} color={colors.primary}>{sportLabel(sportCode, t)}</Text></View> : null}</View>
        <Text size={32} weight={800} color={colors.primary}>{career.rating}</Text>
        <Text variant="label" color={colors.muted}>{t('play.tileSub', { n: career.ratedMatches })}{career.provisional ? ` \u00b7 ${t('play.tileProv')}` : ''}</Text>
      </View>
      <View style={{ width: 1, backgroundColor: colors.hairline }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="xs" weight={600} color={colors.muted}>{t('play.statsFor')}</Text>
        <Text size={32} weight={800}>{Math.round((career.winRate ?? 0) * 100)}%</Text>
        <Pressable onPress={() => router.push('/rankings')} accessibilityRole="link" style={{ minHeight: 24 }}><Text variant="xs" weight={800} color={colors.primary}>{t('play.seeRankings')} {'\u203a'}</Text></Pressable>
      </View>
    </Card>
  );
}

/** Home row: selectors asked to contact me (or my child). */
export function ContactRequestCard({ count }: { count: number }) {
  const { t } = useTranslation(); if (!count) return null;
  return (
    <View style={rowStyle} testID="contact-card">
      <IconChip icon="userplus" tone="blue" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight={800}>{t('sel.title')}{count > 1 ? ` (${count})` : ''}</Text>
        <Text variant="xs" color={colors.muted}>{t('sel.pending', { n: count })}</Text>
      </View>
      <Button compact variant="secondary" title={t('play.view')} onPress={() => router.push('/match/contact-requests')} />
    </View>
  );
}
export { Divider as ActionDivider };
