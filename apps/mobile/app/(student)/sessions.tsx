import { useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@kv/theme';
import { useIsTeen } from '../../src/api/teen';

import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { BottomSheet, Button, Card, Chip, EmptyState, ErrorState, formatINR, Pill, SegmentedControl, Skeleton, Text, toast } from '@kv/ui';
import { useMySessions } from '../../src/api/sessions';
import { resolveInvoiceUrl, useCancelAutopay, useCancelBooking, useMyEnrolments, useMyPayments } from '../../src/api/payments';
import { usePlayers } from '../../src/api/family';
import { RefundSheet } from '../../src/features/sessions/RefundSheet';
import { isCancelled, mapsUrl, whenLabel } from '../../src/features/sessions/util';
import { errorCode } from '../../src/lib/api';
import { istDate } from '../../src/lib/time';

type Tab = 'UPCOMING' | 'PAST' | 'PAYMENTS';
const SPORT_DOT: Record<string, string> = {};

/** S18 My sessions (US-SESS-01, US-PAY-03) */
export default function Sessions() {
  const { t } = useTranslation(); const [tab, setTab] = useState<Tab>('UPCOMING'); const [pid, setPid] = useState<string>();
  const players = usePlayers();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 12 }}>
        <Text variant="h1">{t('sess.title')}</Text>
        <SegmentedControl value={tab} onChange={setTab} options={(['UPCOMING', 'PAST', 'PAYMENTS'] as const).map((k) => ({ value: k, label: t(`sess.${k}`) }))} />
        {tab !== 'PAYMENTS' && (players.data?.length ?? 0) > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Chip label={t('sess.everyone')} active={!pid} onPress={() => setPid(undefined)} />
            {players.data!.map((p) => <Chip key={p.id} label={p.isSelf ? t('switch.self') : p.firstName ?? ''} active={pid === p.id} onPress={() => setPid(p.id)} />)}
          </ScrollView>
        ) : null}
      </View>
      {tab === 'PAYMENTS' ? <Payments /> : <SessionList tab={tab} playerId={pid} />}
    </SafeAreaView>
  );
}

function SessionList({ tab, playerId }: { tab: 'UPCOMING' | 'PAST'; playerId?: string }) {
  const { t } = useTranslation(); const q = useMySessions(tab, playerId); const cancel = useCancelBooking(); const [confirm, setConfirm] = useState<string>();
  const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []);
  const row = (s: Schemas['StudentSession']) => {
    const x = s.session; const url = mapsUrl(x?.venue?.lat, x?.venue?.lng); const cancelled = isCancelled(s);
    return (
      <Card style={{ gap: 8, opacity: cancelled ? 0.7 : 1 }} accessibilityLabel={x?.title}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SPORT_DOT[x?.sportCode ?? ''] ?? colors.primary }} />
          <Text weight={700} style={{ flex: 1 }}>{x?.title}</Text>
          {cancelled ? <Pill tone="orange" label={t('sess.cancelled')} /> : s.attendance ? <Pill tone={s.attendance === 'PRESENT' ? 'green' : 'yellow'} label={t(`sess.${s.attendance.toLowerCase()}`)} /> : null}
        </View>
        <Text variant="sm" weight={600}>{x?.startsAt ? whenLabel(x.startsAt) : ''}</Text>
        <Text variant="xs" color={colors.muted}>{[x?.venue?.name, s.coach?.displayName ? t('sess.with', { coach: s.coach.displayName }) : '', s.player?.displayName].filter(Boolean).join(' · ')}</Text>
        {tab === 'UPCOMING' && !cancelled ? (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {url ? <Button compact variant="secondary" title={t('sess.directions')} onPress={() => void Linking.openURL(url)} /> : null}
            {s.canCheckIn ? <Button compact title={t('sess.checkIn')} onPress={() => router.push({ pathname: '/checkin', params: { sessionId: x?.id } } as never)} /> : null}
            {s.canCancel && s.bookingId ? <Button compact variant="secondary" title={t('sess.cancel')} onPress={() => setConfirm(s.bookingId!)} /> : null}
          </View>
        ) : null}
      </Card>
    );
  };
  return (
    <>
      <FlatList data={q.isLoading || q.isError ? [] : items} keyExtractor={(s, i) => `${s.session?.id}-${s.player?.id}-${i}`} contentContainerStyle={{ padding: 16, gap: 12 }}
        renderItem={({ item }) => row(item)} onEndReached={() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }} onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isFetchingNextPage} onRefresh={() => { void q.refetch(); }} />}
        ListEmptyComponent={q.isLoading ? <View style={{ gap: 12 }}>{[0, 1, 2].map((i) => <Skeleton key={i} height={104} round={16} />)}</View> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> :
          <EmptyState icon="calendar" title={tab === 'UPCOMING' ? t('sess.noUpcoming') : t('sess.noPast')} body={tab === 'UPCOMING' ? t('sess.noUpcomingBody') : undefined} actionLabel={tab === 'UPCOMING' ? t('home.find') : undefined} onAction={() => router.push('/discover')} />} />
      <BottomSheet visible={!!confirm} onClose={() => setConfirm(undefined)} title={t('sess.cancelTitle')} closeLabel={t('common.close')}>
        <Text variant="sm" color={colors.muted}>{t('sess.cancelBody')}</Text>
        <Button variant="accent" title={t('sess.cancel')} loading={cancel.isPending} onPress={() => cancel.mutate(confirm!, { onSuccess: () => setConfirm(undefined), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />
        <Button variant="secondary" title={t('sess.cancelKeep')} onPress={() => setConfirm(undefined)} />
      </BottomSheet>
    </>
  );
}

function Payments() {
  const { t } = useTranslation(); const teen = useIsTeen(); const pay = useMyPayments(); const enrols = useMyEnrolments(); const stop = useCancelAutopay(); const [refund, setRefund] = useState<Schemas['Enrolment']>();
  const items = (pay.data?.pages ?? []).flatMap((p) => p.items ?? []);
  const active = (enrols.data ?? []).filter((e) => e.status === 'ACTIVE' || e.status === 'RENEWAL_DUE' || e.status === 'PENDING_PAYMENT' || e.status === 'OFFERED');
  const invoice = async (id: string) => { try { void Linking.openURL(await resolveInvoiceUrl(id)); } catch { toast(t('pay.invoiceError'), 'error'); } };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} refreshControl={<RefreshControl refreshing={pay.isRefetching} onRefresh={() => { void pay.refetch(); void enrols.refetch(); }} />}>
      <Text variant="h2" style={{ fontSize: 14 }}>{t('sess.enrolments')}</Text>
      {enrols.isLoading ? <Skeleton height={90} round={16} /> : !active.length ? <Text color={colors.muted}>{t('sess.noEnrolments')}</Text> : active.map((e) => (
        <Card key={e.id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text weight={700} style={{ flex: 1 }}>{e.batch?.title} · {e.player?.displayName}</Text><Pill tone={e.status === 'ACTIVE' ? 'green' : 'yellow'} label={t(`sess.enrolStatus.${e.status}`)} /></View>
          <Text variant="xs" color={colors.muted}>{e.cycleEnd ? `${e.cycleStart} → ${e.cycleEnd}` : ''}{e.autopayActive ? ` · ${t('sess.autopayOn')}` : ''}</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {!teen && (e.status === 'PENDING_PAYMENT' || e.status === 'OFFERED' || e.status === 'RENEWAL_DUE') ? <Button compact variant="accent" title={t('sess.payNow')} onPress={() => router.push({ pathname: '/pay/[ref]', params: { ref: e.id!, kind: 'enrolment', go: '1' } })} /> : null}
            {e.autopayActive ? <Button compact variant="secondary" title={t('sess.stopAutopay')} loading={stop.isPending} onPress={() => stop.mutate(e.id!, { onSuccess: () => toast(t('sess.autopayStopped'), 'success'), onError: (er) => toast(errorMessage(errorCode(er), t), 'error') })} /> : null}
            {e.canReview ? <Button compact title={t('review.write')} onPress={() => router.push({ pathname: '/review/[enrolmentId]', params: { enrolmentId: e.id! } } as never)} /> : null}
            {e.status === 'ACTIVE' ? <Button compact variant="secondary" title={t('sess.requestRefund')} onPress={() => setRefund(e)} /> : null}
          </View>
        </Card>
      ))}
      <Text variant="h2" style={{ fontSize: 14 }}>{t('sess.PAYMENTS')}</Text>
      {pay.isLoading ? <Skeleton height={64} round={16} /> : pay.isError ? <ErrorState message={errorMessage(errorCode(pay.error), t)} retryLabel={t('common.retry')} onRetry={() => { void pay.refetch(); }} /> : !items.length ? <EmptyState icon="calendar" title={t('sess.noPayments')} /> : items.map((p) => (
        <Card key={p.id} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text weight={700} style={{ flex: 1 }}>{p.description}</Text><Text weight={800}>{formatINR(p.amountPaise ?? 0)}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="xs" color={colors.muted}>{p.createdAt ? istDate(p.createdAt) : ''} · {t(`sess.payStatus.${p.status}`)}</Text>
            {p.invoiceId ? <Pressable onPress={() => void invoice(p.invoiceId!)} accessibilityRole="button" accessibilityLabel={`${t('pay.invoice')} ${p.description}`} style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="sm" weight={600} color={colors.primary}>{t('pay.invoice')}</Text></Pressable> : null}
          </View>
        </Card>
      ))}
      {pay.hasNextPage ? <Button variant="secondary" title={t('sess.loadMore')} loading={pay.isFetchingNextPage} onPress={() => { void pay.fetchNextPage(); }} /> : null}
      <RefundSheet enrolment={refund} onClose={() => setRefund(undefined)} />
    </ScrollView>
  );
}
