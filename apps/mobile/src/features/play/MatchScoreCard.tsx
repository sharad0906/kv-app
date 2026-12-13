import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Avatar, Card, Icon, Text, sportIcon, type IconName } from '@kv/ui';
import { sportColor, sportLabel } from '../../lib/sport';
import { cardMeta, cardRows, cardVenue, liveContext, type Match } from './util';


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

/** Sport tag: a solid sport-colour disc with the sport glyph and the sport name in bold sport colour (so a multi-sport live feed reads at a glance). */
export function SportTag({ code }: { code?: string | null }) {
  const { t } = useTranslation(); if (!code) return null; const c = sportColor(code, colors.primary); const name = sportLabel(code, t);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: `${c}14`, borderRadius: 999, paddingLeft: 3, paddingRight: 10, paddingVertical: 3 }} testID="sport-tag" accessibilityLabel={name}>
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}><Icon name={sportIcon(code)} size={12} color="#fff" /></View>
      <Text variant="xs" weight={800} color={c} style={{ letterSpacing: 0.3 }}>{name}</Text>
    </View>);
}

/**
 * One scorecard for every match list: context header + status pill, a "date | format | venue" line and one row per side
 * (games won and the current or per-game score on the right, the leader in bold).
 */
export function MatchScoreCard({ m, onPress, width, testID = 'match-card', headRight, hint, watch }: { m: Match; onPress: () => void; width?: number; testID?: string; headRight?: React.ReactNode; hint?: string; watch?: string }) {
  const { t } = useTranslation(); const rows = cardRows(m); const ctx = liveContext(m, t('play.friendly')); const live = m.status === 'LIVE'; const upcoming = m.status === 'SCHEDULED';
  const meta = cardMeta({ ...m, venueName: null, cityName: null, court: null }, { played: t('play.played'), created: t('play.created'), liveStarted: t('play.liveStarted'), today: t('play.today') }, t(`play.${m.format}`));
  const venue = cardVenue(m); const head = { color: colors.muted, letterSpacing: 0.6 } as const;
  return (
    <Card onPress={onPress} accessibilityLabel={`${sportLabel(m.sportCode, t)} · ${rows[0].name} ${t('play.vs')} ${rows[1].name}`} style={{ gap: 6, overflow: 'hidden', ...(width ? { width } : { alignSelf: 'stretch' }) }} testID={testID}>
      {m.sportCode ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: sportColor(m.sportCode, colors.primary) }} testID="sport-accent" /> : null}
      <View style={{ flexDirection: 'row', justifyContent: m.sportCode ? 'space-between' : 'flex-end', alignItems: 'center', gap: 8, marginTop: m.sportCode ? 2 : 0 }}>
        <SportTag code={m.sportCode} /><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{headRight}<StatusPill status={m.status} /></View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text size={15} weight={800} numberOfLines={1} testID="match-context">{ctx}</Text>
          <Text variant="xs" color={colors.muted} numberOfLines={1} ellipsizeMode="tail" testID="match-when">{meta}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text variant="xs" color={colors.muted} numberOfLines={1} ellipsizeMode="tail" style={{ flex: 1 }} testID="match-venue">{venue}</Text>
            {hint ? <Text variant="xs" weight={800} color={colors.accent}>{hint}</Text> : null}
          </View>
        </View>
      </View>
      <View style={{ gap: 8, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text variant="label" weight={700} style={{ flex: 1, ...head }}>{t('play.colPlayer').toUpperCase()}</Text>
          {upcoming ? null : <Text variant="label" weight={700} style={{ ...head, minWidth: live ? 56 : 90, textAlign: 'right' }}>{t(m.sportCode === 'VOLLEYBALL' ? 'vb.colSets' : 'play.colGames').toUpperCase()}</Text>}
          {live ? <Text variant="label" weight={700} style={{ ...head, minWidth: 56, textAlign: 'right' }}>{t('play.colPoints').toUpperCase()}</Text> : null}
        </View>
        {rows.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} testID="match-row">
            <Avatar name={r.name} size={28} />
            <Text weight={r.lead && !upcoming ? 800 : 600} style={{ flex: 1 }} numberOfLines={1} ellipsizeMode="tail">{r.name}</Text>
            {upcoming ? null : live ? (<><Text weight={600} color={colors.muted} style={{ minWidth: 56, textAlign: 'right' }}>{r.gamesWon}</Text><Text size={20} weight={r.lead ? 800 : 600} style={{ minWidth: 56, textAlign: 'right' }}>{r.current}</Text></>)
              : (<><Text variant="sm" color={colors.muted} style={{ minWidth: 60, textAlign: 'right' }}>{r.games.join('  ')}</Text><Text size={20} weight={r.lead ? 800 : 600} style={{ minWidth: 30, textAlign: 'right' }}>{r.gamesWon}</Text></>)}
          </View>))}
      </View>
      {watch ? <View style={{ marginTop: 6, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }} testID="watch-live"><Text weight={800} color={colors.primary}>{watch}</Text></View> : null}
    </Card>
  );
}
