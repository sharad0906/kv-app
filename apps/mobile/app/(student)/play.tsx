import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Card, Icon, Text, type IconName } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useLiveToWatch } from '../../src/api/matches';
import { useMyPlaySessions } from '../../src/api/playSessions';
import { useMyContactRequests } from '../../src/api/selector';
import { useSports } from '../../src/api/hooks';
import { scoringSports } from '../../src/features/play/scoringSports';
import { SportTag } from '../../src/features/play/MatchScoreCard';
import { sportLabel } from '../../src/lib/sport';

/** Play tab: Start a match, Tournaments, Live now, My matches (Phase 2 section 11) */
export default function Play() {
  const { t } = useTranslation(); const sp = scoringSports(useSports().data); const live = useLiveToWatch(10); const n = live.items.length; const sess = useMyPlaySessions().data ?? []; const pend = useMyContactRequests('PENDING').data?.length ?? 0;
  const rows: { key: string; icon: IconName; title: string; sub: string; href: string; badge?: string; primary?: boolean }[] = [
    { key: 'start', icon: 'plus', title: t('play.startMatch'), sub: t('play.startSub'), href: '/match/new', primary: true },
    { key: 'session', icon: 'users', title: t('ps.start'), sub: t('ps.startSub'), href: '/play-session/new' },
    { key: 'tournaments', icon: 'trophy', title: t('play.tournaments'), sub: t('play.tournamentsSub'), href: '/match/tournaments' },
    { key: 'live', icon: 'ball', title: t('play.liveNow'), sub: t('play.liveSub'), href: '/match/live-now', badge: n ? `${n}` : undefined },
    ...(pend ? [{ key: 'contact', icon: 'users' as IconName, title: t('sel.title'), sub: t('sel.pending', { n: pend }), href: '/match/contact-requests', badge: `${pend}` }] : []),
    { key: 'mine', icon: 'calendar', title: t('play.myMatches'), sub: t('play.myMatchesSub'), href: '/match/mine' },
  ];
  return (
    <Screen>
      <Text variant="h1">{t('play.title')}</Text>
      {sp.length ? (
        <View style={{ gap: 6 }} testID="play-sports">
          {sp.length > 1 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{sp.map((x) => <SportTag key={x.code} code={x.code} />)}</View> : null}
          <Text variant="xs" color={colors.muted} testID="sports-note">{sp.length === 1 ? t('play.soonOne', { sport: sportLabel(sp[0].code, t) }) : t('play.soonMore')}</Text>
        </View>) : null}
      {rows.map((r) => (
        <Card key={r.key} onPress={() => router.push(r.href as never)} accessibilityLabel={r.title} testID={`play-${r.key}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 14, ...(r.primary ? { backgroundColor: colors.primary, borderColor: colors.primary } : {}) }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: r.primary ? 'rgba(255,255,255,0.16)' : colors.primarySoft }}><Icon name={r.icon} size={22} color={r.primary ? '#fff' : colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text weight={800} color={r.primary ? '#fff' : colors.ink}>{r.title}</Text>
            <Text variant="sm" color={r.primary ? '#DCE6F8' : colors.muted}>{r.sub}</Text>
          </View>
          {r.badge ? <View style={{ backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}><Text variant="xs" weight={800} color="#fff">{r.badge}</Text></View> : null}
        </Card>
      ))}
      {sess.length ? <Text variant="h2">{t('ps.mine')}</Text> : null}
      {sess.slice(0, 5).map((x) => (
        <Card key={x.id} onPress={() => router.push(`/play-session/${x.id}` as never)} accessibilityLabel={x.name} testID="session-card" style={{ gap: 2 }}>
          <Text weight={800}>{x.name}</Text><Text variant="sm" color={colors.muted}>{[x.venue, t(`ps.s_${x.status}`), t('ps.by', { name: x.creatorName ?? '' })].filter(Boolean).join(' · ')}</Text>
        </Card>))}
    </Screen>
  );
}
