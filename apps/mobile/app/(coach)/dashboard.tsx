import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, Button, Card, Chip, ErrorState, formatINR, GradientBox, Icon, LogoMark, Pill, Skeleton, Text, sportIcon } from '@kv/ui';
import { InvitesCard } from '../../src/features/academy/InvitesCard';
import { CoachStart } from '../../src/features/home/CoachStart';
import { useCoachVenues } from '../../src/api/coach';
import { useCoachBatches } from '../../src/api/schedule';
import { Screen } from '../../src/components/Screen';
import { useCoachDashboard } from '../../src/api/dashboard';
import { useCoachSelf } from '../../src/api/coach';
import { useMe } from '../../src/api/hooks';
import { attendanceBar, changeLabel, dayLabel, greetingPart } from '../../src/features/dashboard/util';
import { istDate, istTimeLabel, todayIst } from '../../src/lib/time';
import { errorCode } from '../../src/lib/api';
import { sportLabel } from '../../src/lib/sport';

const Tile = ({ label, value, tone }: { label: string; value: string; tone?: string }) => <Card style={{ flex: 1, padding: 12, gap: 2 }}><Text variant="label" weight={600} color={colors.muted}>{label}</Text><Text size={20} weight={800} color={tone}>{value}</Text></Card>;

/** S08 Coach dashboard (US-DASH-01) */
export default function Dashboard() {
  const { t } = useTranslation(); const me = useMe(); const self = useCoachSelf();
  const sports = (self.data?.sports ?? []).filter((s) => s.status === 'VERIFIED'); const [sport, setSport] = useState<string>();
  const venues = useCoachVenues(); const batches = useCoachBatches(); const start = <CoachStart self={self.data} venues={venues.data?.length ?? 0} batches={batches.data?.length ?? 0} name={me.data?.name ?? ''} />;
  const q = useCoachDashboard(sport); const d = q.data; const change = changeLabel(d?.changeVsLastMonthPct);
  const unverified = q.isError && ['FORBIDDEN', 'NOT_FOUND', 'COACH_NOT_VERIFIED'].includes(errorCode(q.error));
  const statusCard = (
    <Card style={{ gap: 10 }}><Text weight={700}>{t('dash.verifyBanner')}</Text><Text variant="sm" color={colors.muted}>{t('dash.notVerified')}</Text><Button variant="secondary" title={t('dash.viewStatus')} onPress={() => router.push('/coach-onboarding/status')} /></Card>
  );
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching}>
      <GradientBox style={{ padding: 18, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><LogoMark size={32} /><Text weight={800} color="#fff">Whistle-Up</Text></View>
          <Avatar name={me.data?.name ?? ''} uri={me.data?.avatarUrl} size="lg" />
        </View>
        <View><Text variant="xs" weight={600} color="#DCE6F8">{t(`dash.${greetingPart()}`)}</Text><Text size={28} weight={800} color="#fff" testID="dash-greeting">{d?.greetingName ?? me.data?.name?.split(' ')[0] ?? ''}</Text></View>
      </GradientBox>
      {sports.length > 1 ? <View style={{ flexDirection: 'row', gap: 8 }}>{sports.map((s) => <Chip key={s.sportCode} icon={sportIcon(s.sportCode)} label={sportLabel(s.sportCode, t)} active={(sport ?? d?.sportCode) === s.sportCode} onPress={() => setSport(s.sportCode)} />)}</View> : null}
      <InvitesCard />
      {q.isLoading ? <><Skeleton height={120} round={20} /><Skeleton height={64} round={16} /><Skeleton height={140} round={16} /></> : unverified ? <>{statusCard}{start}</> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : (
        <>
          <Pressable onPress={() => router.push('/earnings')} accessibilityRole="button" accessibilityLabel={`${t('dash.collected')} ${formatINR(d?.collectedThisMonthPaise ?? 0)}. ${t('dash.earnings')}`}>
            <View style={{ backgroundColor: colors.navy, borderRadius: 20, padding: 18, gap: 6 }}>
              <Text variant="xs" weight={600} color="#DCE6F8">{t('dash.collected')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text size={28} weight={800} color="#fff" testID="dash-collected">{formatINR(d?.collectedThisMonthPaise ?? 0)}</Text>
                {change ? <View style={{ backgroundColor: change.up ? 'rgba(22,163,74,.2)' : 'rgba(239,68,68,.2)', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 }}><Text variant="xs" weight={700} color={change.up ? '#4ADE80' : '#FCA5A5'}>{change.text}</Text></View> : null}
              </View>
              <Text variant="xs" color="#DCE6F8">{d?.nextPayout ? t('dash.nextPayout', { amount: formatINR(d.nextPayout.amountPaise ?? 0), date: dayLabel(d.nextPayout.date!) }) : t('dash.noPayout')}</Text>
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Tile label={t('dash.occupancy')} value={`${d?.occupancyPct ?? 0}%`} /><Tile label={t('dash.enquiries')} value={String(d?.newEnquiries7d ?? 0)} /><Tile label={t('dash.score')} value={d?.coachScore != null ? String(d.coachScore) : '–'} tone={colors.primary} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text variant="h2">{t('dash.today')}</Text><Text variant="sm" weight={600} color={colors.primary}>{dayLabel(todayIst())}</Text></View>
          {!(d?.today?.length) ? <Card style={{ gap: 4 }}><Text weight={700}>{t('dash.noToday')}</Text><Text variant="sm" color={colors.muted}>{t('dash.noTodayBody')}</Text></Card> : d.today.map((x) => {
            const s = x.session; const oo = s?.kind === 'ONE_ON_ONE';
            return oo ? (
              <Card key={s?.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}><Text weight={700}>{t('dash.oneOnOne', { who: x.oneOnOnePlayer ?? '' })}</Text><Text variant="xs" color={colors.muted}>{s?.startsAt ? istTimeLabel(s.startsAt) : ''}{x.isTrial ? ` · ${t('dash.trial')}` : ''}</Text></View>
                {x.isTrial ? <Pill label={t('dash.trial')} /> : null}
              </Card>
            ) : (
              <Card key={s?.id} style={{ gap: 10, borderLeftWidth: 4, borderLeftColor: colors.accent }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}><Text weight={700}>{s?.title}</Text><Text variant="xs" color={colors.muted}>{s?.startsAt ? `${istTimeLabel(s.startsAt)}–${istTimeLabel(s.endsAt!)}` : ''} · {s?.venue?.name}</Text></View>
                  {x.isLive ? <Pill tone="orange" label={t('dash.live')} /> : null}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ flex: 1, height: 8, borderRadius: 99, backgroundColor: colors.border, overflow: 'hidden' }}><View style={{ width: `${attendanceBar(x.checkedIn, x.expected)}%`, height: '100%', backgroundColor: colors.success }} /></View>
                  <Text variant="xs" weight={700}>{t('dash.checkedIn', { n: x.checkedIn ?? 0, total: x.expected ?? 0 })}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button flex compact variant="secondary" title={t('dash.showQr')} onPress={() => router.push(`/qr/${s?.id}`)} />
                  <Button flex compact title={t('dash.markAttendance')} onPress={() => router.push(`/attendance/${s?.id}`)} />
                </View>
              </Card>
            );
          })}
          {(d?.assessmentsDue ?? 0) > 0 ? (
            <Pressable onPress={() => router.push('/students')} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.warningSoft, borderRadius: 12, padding: 12 }}>
              <Icon name="clock" size={16} color="#B45309" /><Text variant="xs" weight={600} color="#92400E" style={{ flex: 1 }}>{t('dash.assessmentsDue', { n: d?.assessmentsDue })}</Text><Text variant="xs" weight={700} color="#92400E">{t('dash.start')}</Text>
            </Pressable>
          ) : null}
          {!batches.isLoading && (batches.data?.length ?? 0) === 0 ? start : null}
        </>
      )}
    </Screen>
  );
}
