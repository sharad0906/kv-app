import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Card, Icon, Text, type IconName } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useLiveMatches } from '../../src/api/matches';
import { useMyContactRequests } from '../../src/api/selector';

/** Play tab: Start a match, Tournaments, Live now, My matches (Phase 2 section 11) */
export default function Play() {
  const { t } = useTranslation(); const live = useLiveMatches(1); const n = live.data?.items?.length ?? 0; const pend = useMyContactRequests('PENDING').data?.length ?? 0;
  const rows: { key: string; icon: IconName; title: string; sub: string; href: string; badge?: string; primary?: boolean }[] = [
    { key: 'start', icon: 'plus', title: t('play.startMatch'), sub: t('play.startSub'), href: '/match/new', primary: true },
    { key: 'tournaments', icon: 'trophy', title: t('play.tournaments'), sub: t('play.tournamentsSub'), href: '/match/tournaments' },
    { key: 'live', icon: 'ball', title: t('play.liveNow'), sub: t('play.liveSub'), href: '/match/live-now', badge: n ? t('play.status.LIVE') : undefined },
    ...(pend ? [{ key: 'contact', icon: 'users' as IconName, title: t('sel.title'), sub: t('sel.pending', { n: pend }), href: '/match/contact-requests', badge: `${pend}` }] : []),
    { key: 'mine', icon: 'calendar', title: t('play.myMatches'), sub: t('play.myMatchesSub'), href: '/match/mine' },
  ];
  return (
    <Screen>
      <Text variant="h1">{t('play.title')}</Text>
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
    </Screen>
  );
}
