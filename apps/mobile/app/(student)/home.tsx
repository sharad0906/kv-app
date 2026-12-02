import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, CoachCard, ErrorState, formatINR, Icon, Pill, Skeleton, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayerSwitcher } from '../../src/components/PlayerSwitcher';
import { useHome } from '../../src/api/sessions';
import { useMe } from '../../src/api/hooks';
import { feeLabel } from '../../src/features/discover/format';
import { mapsUrl, whenLabel } from '../../src/features/sessions/util';
import { errorCode } from '../../src/lib/api';

/** S27 Student home (US-HOME-01): next session, renewals, latest assessment, recommended coaches */
export default function Home() {
  const { t } = useTranslation(); const me = useMe(); const q = useHome(); const h = q.data;
  const next = h?.nextSession; const url = mapsUrl(next?.session?.venue?.lat, next?.session?.venue?.lng);
  return (
    <Screen onRefresh={() => { void q.refetch(); void me.refetch(); }} refreshing={q.isRefetching}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="h1" testID="home-greeting">{t('home.hi', { name: me.data?.name?.split(' ')[0] ?? '' })}</Text>
        <Pressable onPress={() => router.push('/notifications')} accessibilityRole="button" accessibilityLabel={t('notif.bell', { n: me.data?.unreadNotifications ?? 0 })} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="bell" size={20} />{(me.data?.unreadNotifications ?? 0) > 0 ? <View style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} /> : null}
        </Pressable>
      </View>
      <PlayerSwitcher />
      {q.isLoading ? <><Skeleton height={110} round={16} /><Skeleton height={90} round={16} /><Skeleton height={116} round={16} /></> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : (
        <>
          {(h?.renewalsDue ?? []).map((e) => (
            <Card key={e.id} style={{ gap: 6, backgroundColor: colors.accentSoft, borderColor: colors.accent }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text weight={700}>{t('home.renewal')}</Text><Text weight={800}>{formatINR(e.amountDuePaise ?? 0)}</Text></View>
              <Text variant="sm" color={colors.muted}>{t('home.renewBody', { batch: e.batch?.title ?? '', player: e.player?.displayName ?? '' })}</Text>
              <Button compact variant="accent" title={t('home.payNow')} onPress={() => router.push({ pathname: '/pay/[ref]', params: { ref: e.id!, kind: 'enrolment', go: '1' } })} />
            </Card>
          ))}
          <Text variant="h2">{t('home.next')}</Text>
          {next?.session ? (
            <Card style={{ gap: 8, backgroundColor: colors.navy }} testID="next-session">
              <Text weight={800} color="#fff" size={18}>{next.session.title}</Text>
              <Text variant="sm" weight={600} color="#B6C3DA">{next.session.startsAt ? whenLabel(next.session.startsAt) : ''}</Text>
              <Text variant="xs" color="#B6C3DA">{[next.session.venue?.name, next.coach?.displayName, next.player?.displayName].filter(Boolean).join(' · ')}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {url ? <Button compact variant="secondary" title={t('sess.directions')} onPress={() => void Linking.openURL(url)} /> : null}
                {next.canCheckIn ? <Button compact variant="accent" title={t('sess.checkIn')} onPress={() => router.push({ pathname: '/checkin', params: { sessionId: next.session?.id } } as never)} /> : null}
              </View>
            </Card>
          ) : (
            <Card style={{ gap: 8 }}><Text weight={700}>{t('home.noNext')}</Text><Text variant="sm" color={colors.muted}>{t('home.noNextBody')}</Text><Button compact title={t('home.find')} onPress={() => router.push('/discover')} /></Card>
          )}
          {h?.latestAssessment ? (
            <Card style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant="h2" style={{ fontSize: 14 }}>{t('home.assessment')}</Text><Text variant="xs" color={colors.muted}>{t('home.assessedBy', { coach: h.latestAssessment.coach?.displayName ?? '' })}</Text></View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{h.latestAssessment.scores?.slice(0, 4).map((s) => <Pill key={s.skillCode} tone={(s.delta ?? 0) > 0 ? 'green' : 'blue'} label={`${s.label} ${s.score}${s.delta ? ` (${s.delta > 0 ? '+' : ''}${s.delta})` : ''}`} />)}</View>
            </Card>
          ) : null}
          {(h?.recommended?.length ?? 0) > 0 ? <Text variant="h2">{t('home.recommended')}</Text> : null}
          {h?.recommended?.map((c) => (
            <CoachCard key={c.coachId} name={c.displayName!} verified={c.verified} avatarUrl={c.photoUrl} headline={[c.headline, c.yearsCoaching ? `${c.yearsCoaching} yrs` : ''].filter(Boolean).join(' · ')}
              areaLine={[c.area, c.distanceKm != null ? t('disc.km', { n: c.distanceKm }) : ''].filter(Boolean).join(' · ')} rating={c.ratingAvg} reviewCount={c.reviewCount}
              scoreLabel={c.coachScore != null ? t('disc.score', { n: c.coachScore }) : undefined} feeLabel={feeLabel(c, t)} availabilityLine={c.availabilityLine} availabilityTone={c.availabilityTone} onPress={() => router.push(`/coaches/${c.coachId}`)} />
          ))}
        </>
      )}
    </Screen>
  );
}
