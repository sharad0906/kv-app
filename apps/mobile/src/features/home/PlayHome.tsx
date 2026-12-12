import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Card, Pill, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { gamesLabel, hoursLeft, liveContext, liveMeta, liveRows, sideName, type Match } from '../play/util';

/** Red dot that pulses; still when the user prefers reduced motion. */
function LiveDot() {
  const [reduce, setReduce] = useState(false); const o = useRef(new Animated.Value(1)).current;
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled?.().then(setReduce).catch(() => undefined); }, []);
  useEffect(() => {
    if (reduce) { o.setValue(1); return undefined; }
    const loop = Animated.loop(Animated.sequence([Animated.timing(o, { toValue: 0.25, duration: 700, useNativeDriver: true }), Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true })]));
    loop.start(); return () => loop.stop();
  }, [reduce, o]);
  return <Animated.View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', opacity: o }} testID="live-dot" />;
}

/** Scorecard-style live card: context + LIVE pill, meta line, one row per side. */
export function LiveCard({ m, width }: { m: Match; width: number }) {
  const { t } = useTranslation(); const rows = liveRows(m); const ctx = liveContext(m as never, t('play.friendly'));
  const meta = liveMeta(m as never, new Date(), t('play.today'), t(`play.${m.format}`));
  return (
    <Card onPress={() => router.push(`/match/${m.id}/live` as never)} accessibilityLabel={`${rows[0].name} ${t('play.vs')} ${rows[1].name}`} style={{ width, gap: 10 }} testID="live-card">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text weight={800} style={{ flex: 1 }} numberOfLines={1} testID="live-context">{ctx}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.danger, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }} testID="live-pill"><LiveDot /><Text variant="xs" weight={800} color="#fff">{t('play.livePill')}</Text></View>
      </View>
      {meta ? <Text variant="xs" color={colors.muted} numberOfLines={1} testID="live-meta">{meta}</Text> : null}
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} testID="live-row">
          <Text weight={r.lead ? 800 : 500} style={{ flex: 1 }} numberOfLines={1}>{r.name}</Text>
          <Text variant="sm" color={colors.muted}>{r.gamesWon}</Text>
          <Text size={20} weight={r.lead ? 800 : 500} style={{ minWidth: 32, textAlign: 'right' }}>{r.current}</Text>
        </View>))}
    </Card>
  );
}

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
