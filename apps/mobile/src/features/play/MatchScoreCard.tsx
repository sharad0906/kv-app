import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Card, Icon, Text, type IconName } from '@kv/ui';
import { cardMeta, cardRows, cardVenue, liveContext, type Match } from './util';

/** Every match card has the same height; long text truncates with an ellipsis. */
export const CARD_HEIGHT = 176;

/** Red dot that pulses; still when the user prefers reduced motion. */
export function LiveDot() {
  const [reduce, setReduce] = useState(false); const o = useRef(new Animated.Value(1)).current;
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled?.().then(setReduce).catch(() => undefined); }, []);
  useEffect(() => {
    if (reduce) { o.setValue(1); return undefined; }
    const loop = Animated.loop(Animated.sequence([Animated.timing(o, { toValue: 0.25, duration: 700, useNativeDriver: true }), Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true })]));
    loop.start(); return () => loop.stop();
  }, [reduce, o]);
  return <Animated.View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', opacity: o }} testID="live-dot" />;
}

const STYLE: Record<string, { bg: string; fg: string; icon?: IconName }> = {
  SCHEDULED: { bg: colors.subtle, fg: colors.muted, icon: 'calendar' },
  CONFIRMED: { bg: colors.successSoft, fg: colors.successText, icon: 'check' },
  SUBMITTED: { bg: colors.warningSoft, fg: colors.warningText, icon: 'clock' },
  DISPUTED: { bg: colors.dangerSoft, fg: colors.danger, icon: 'alert' },
  VOIDED: { bg: colors.subtle, fg: colors.muted },
};
/** Status pill with an icon: LIVE (red, pulsing dot), Scheduled, Confirmed, Awaiting confirmation, Disputed. */
export function StatusPill({ status }: { status: string }) {
  const { t } = useTranslation();
  if (status === 'LIVE') return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.danger, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }} testID="live-pill" accessibilityLabel={t('play.status.LIVE')}><LiveDot /><Text variant="xs" weight={800} color="#fff">{t('play.livePill')}</Text></View>);
  const st = STYLE[status] ?? STYLE.VOIDED;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: st.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }} testID="status-pill">
      {st.icon ? <Icon name={st.icon} size={12} color={st.fg} /> : null}<Text variant="xs" weight={700} color={st.fg}>{t(`play.status.${status}`)}</Text></View>);
}

/**
 * One scorecard for every match list: context header + status pill, a "date | format | venue" line and one row per side
 * (games won and the current or per-game score on the right, the leader in bold).
 */
export function MatchScoreCard({ m, onPress, width, testID = 'match-card', headRight, hint }: { m: Match; onPress: () => void; width?: number; testID?: string; headRight?: React.ReactNode; hint?: string }) {
  const { t } = useTranslation(); const rows = cardRows(m); const ctx = liveContext(m, t('play.friendly')); const live = m.status === 'LIVE'; const upcoming = m.status === 'SCHEDULED';
  const meta = cardMeta({ ...m, venueName: null, cityName: null, court: null }, { played: t('play.played'), created: t('play.created'), liveStarted: t('play.liveStarted'), today: t('play.today') }, t(`play.${m.format}`));
  const venue = cardVenue(m);
  return (
    <Card onPress={onPress} accessibilityLabel={`${rows[0].name} ${t('play.vs')} ${rows[1].name}`} style={{ gap: 8, height: CARD_HEIGHT, overflow: 'hidden', ...(width ? { width } : { alignSelf: 'stretch' }) }} testID={testID}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text weight={800} style={{ flex: 1 }} numberOfLines={1} testID="match-context">{ctx}</Text>
        {headRight}<StatusPill status={m.status} />
      </View>
      <Text variant="xs" color={colors.muted} numberOfLines={1} ellipsizeMode="tail" style={{ minHeight: 16 }} testID="match-when">{meta}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 16 }}>
        <Text variant="xs" color={colors.muted} numberOfLines={1} ellipsizeMode="tail" style={{ flex: 1 }} testID="match-venue">{venue}</Text>
        {hint ? <Text variant="xs" weight={800} color={colors.accent}>{hint}</Text> : null}
      </View>
      <View style={{ gap: 6 }}>
        {rows.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} testID="match-row">
            <Text weight={r.lead ? 800 : 500} style={{ flex: 1 }} numberOfLines={1} ellipsizeMode="tail">{r.name}</Text>
            {upcoming ? null : live ? (<><Text variant="sm" color={colors.muted}>{r.gamesWon}</Text><Text size={20} weight={r.lead ? 800 : 500} style={{ minWidth: 32, textAlign: 'right' }}>{r.current}</Text></>)
              : (<><Text variant="sm" color={colors.muted}>{r.games.join('  ')}</Text><Text size={20} weight={r.lead ? 800 : 500} style={{ minWidth: 24, textAlign: 'right' }}>{r.gamesWon}</Text></>)}
          </View>))}
      </View>
    </Card>
  );
}
