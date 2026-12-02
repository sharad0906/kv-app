import { useState } from 'react';
import { Linking, Share, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, ErrorState, formatINR, SegmentedControl, Skeleton, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayerSwitcher } from '../../src/components/PlayerSwitcher';
import { useHome } from '../../src/api/sessions';
import { useMe } from '../../src/api/hooks';
import { usePlayerSport } from '../../src/api/players';
import { useLeaderboard } from '../../src/api/rankings';
import { useMySessions } from '../../src/api/sessions';
import { istDate, todayIst } from '../../src/lib/time';
import { useActivePlayer } from '../../src/store/player';
import { Badges, BoardTeaser, Hero, Illustrated, LiveStrip, NextCard, QuickActions, RecoCarousel, SectionHead, StatRow, useNow, type LiveItem } from '../../src/features/home/HomeSections';
import { ratingTile } from '../../src/features/player/assessment';
import { mapsUrl } from '../../src/features/sessions/util';
import { errorCode } from '../../src/lib/api';

/** S27 Student / parent home (US-HOME-01): hero, next session with countdown, stats, coaches, leaderboard, badges */
export default function Home() {
  const { t } = useTranslation(); const me = useMe(); const q = useHome(); const h = q.data; const now = useNow(); const { playerId } = useActivePlayer();
  const player = me.data?.players?.find((p) => p.id === playerId) ?? me.data?.players?.find((p) => p.isSelf) ?? me.data?.players?.[0];
  const sport = h?.sports?.[0] ?? player?.sports?.[0]?.sportCode;
  const ps = usePlayerSport(player?.id, sport); const s = ps.data; const rt = ratingTile(s);
  const [scope, setScope] = useState<'CITY' | 'STATE'>('CITY');
  const up = useMySessions('UPCOMING', player?.id); const past = useMySessions('PAST', player?.id);
  const live: LiveItem[] = [
    ...(up.data?.pages?.[0]?.items ?? []).filter((x) => x.session?.startsAt && istDate(x.session.startsAt) === todayIst()).map((x): LiveItem => ({ key: `u${x.session?.id}`, tone: new Date(x.session!.startsAt!).getTime() <= now ? 'live' : 'today', text: `${x.session?.title} · ${x.session?.startsAt ? new Date(x.session.startsAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : ''}` })),
    ...(past.data?.pages?.[0]?.items ?? []).slice(0, 3).map((x): LiveItem => ({ key: `p${x.session?.id}`, tone: 'result', text: `${x.session?.title} · ${x.attendance ? t(`sess.${x.attendance.toLowerCase()}`) : ''}` })),
  ];
  const board = useLeaderboard({ type: 'PLAYER', sportCode: sport, scope }, me.data?.city ? { id: me.data.city.id, state: me.data.city.state } : undefined);
  const rows = (board.data?.pages?.[0]?.items ?? []).slice(0, 3);
  const next = h?.nextSession; const url = mapsUrl(next?.session?.venue?.lat, next?.session?.venue?.lng);
  const att = s?.attendanceThisMonth;
  return (
    <Screen onRefresh={() => { void q.refetch(); void me.refetch(); void ps.refetch(); }} refreshing={q.isRefetching}>
      <Hero name={me.data?.name?.split(' ')[0] ?? ''} unread={me.data?.unreadNotifications ?? 0} />
      <PlayerSwitcher />
      {q.isLoading ? <><Skeleton height={130} round={20} /><Skeleton height={96} round={16} /><Skeleton height={150} round={16} /></> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : (
        <>
          {(h?.renewalsDue ?? []).map((e) => (
            <Card key={e.id} style={{ gap: 6, backgroundColor: colors.accentSoft, borderColor: colors.accent }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text weight={700}>{t('home.renewal')}</Text><Text weight={800}>{formatINR(e.amountDuePaise ?? 0)}</Text></View>
              <Text variant="sm" color={colors.muted}>{t('home.renewBody', { batch: e.batch?.title ?? '', player: e.player?.displayName ?? '' })}</Text>
              <Button compact variant="accent" title={t('home.payNow')} onPress={() => router.push({ pathname: '/pay/[ref]', params: { ref: e.id!, kind: 'enrolment', go: '1' } })} />
            </Card>
          ))}
          {live.length ? <LiveStrip items={live} /> : null}
          <QuickActions items={[
            { key: 'trial', label: t('home.qaTrial'), icon: 'calendar', tone: colors.primary, onPress: () => router.push('/discover') },
            { key: 'checkin', label: t('home.qaCheckIn'), icon: 'qr', tone: colors.success, onPress: () => router.push('/checkin' as never) },
            { key: 'find', label: t('home.find'), icon: 'search', tone: colors.accent, onPress: () => router.push('/discover') },
            { key: 'invite', label: t('home.qaInvite'), icon: 'share', tone: colors.navy, onPress: () => { void Share.share({ message: t('home.inviteText') }).catch(() => undefined); } },
          ]} />
          <SectionHead title={t('home.next')} />
          {next?.session
            ? <NextCard s={next} now={now} onOpen={() => router.push('/sessions')} onDirections={url ? () => void Linking.openURL(url) : undefined} onCheckIn={next.canCheckIn ? () => router.push({ pathname: '/checkin', params: { sessionId: next.session?.id } } as never) : undefined} />
            : <Illustrated title={t('home.noNextTitle')} body={t('home.noNextBody')} cta={t('home.find')} onCta={() => router.push('/discover')} />}
          {sport ? (
            <StatRow items={[
              { label: t('home.statAtt'), value: att ? `${att.attended ?? 0}/${att.held ?? 0}` : t('home.noStat'), sub: t('home.statAttSub'), icon: 'calendar', tone: colors.primary },
              { label: t('home.statRating'), value: rt.value, sub: t('home.statRatingSub', { sport }), icon: 'badge', tone: colors.success },
              { label: t('home.statRank'), value: s?.rank?.rank ? `#${s.rank.rank}` : t('home.noStat'), sub: s?.rank ? t('home.statRankSub', { label: s.rank.scopeLabel ?? '' }) : undefined, icon: 'trophy', tone: colors.accent },
            ]} />
          ) : null}
          <SectionHead title={t('home.coachesNear')} action={t('home.seeAll')} onAction={() => router.push('/discover')} />
          {h?.recommended?.length ? <RecoCarousel items={h.recommended} /> : <Illustrated title={t('home.noRecoTitle')} body={t('home.noRecoBody')} cta={t('home.find')} onCta={() => router.push('/discover')} />}
          {sport ? (
            <>
              <SectionHead title={t('home.topIn', { sport })} action={t('home.seeAll')} onAction={() => router.push('/rankings')} />
              <SegmentedControl value={scope} onChange={setScope} options={[{ value: 'CITY', label: me.data?.city?.name ?? t('home.city') }, { value: 'STATE', label: me.data?.city?.state ?? t('home.state') }]} />
              {board.isLoading ? <Skeleton height={140} round={16} /> : rows.length ? <BoardTeaser rows={rows} me={board.data?.pages?.[0]?.me} /> : <Text variant="sm" color={colors.muted}>{t('home.noBoard')}</Text>}
            </>
          ) : null}
          <SectionHead title={t('home.badges')} />
          {s?.badges?.length ? <Badges items={s.badges} /> : <Text variant="sm" color={colors.muted}>{t('home.noBadges')}</Text>}
        </>
      )}
    </Screen>
  );
}
