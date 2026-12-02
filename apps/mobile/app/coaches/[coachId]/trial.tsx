import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueries } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { unwrap, type Schemas } from '@kv/api-client';
import { Button, Card, EmptyState, ErrorState, formatINR, Icon, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { api } from '../../../src/lib/api';
import { errorCode } from '../../../src/lib/api';
import { useCoachPublic, useCoachSlots, useCreateBooking, usePublicBatches } from '../../../src/api/discovery';
import { usePlayers } from '../../../src/api/family';
import { useActivePlayer } from '../../../src/store/player';
import { addDaysIso, istDate, istTimeLabel, todayIst } from '../../../src/lib/time';
import { bookingBody, calendarUrl, eligibleFor, groupByDate, playerState, sessionChoice, slotChoice, type Choice } from '../../../src/features/discover/trial';

const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** S17 Book trial (US-ENROL-01) */
export default function BookTrial() {
  const { t } = useTranslation(); const { coachId } = useLocalSearchParams<{ coachId: string }>();
  const coach = useCoachPublic(coachId); const players = usePlayers(); const book = useCreateBooking(); const active = useActivePlayer();
  const sportCode = coach.data?.sports?.[0]?.sportCode;
  const batches = usePublicBatches(coachId, undefined);
  const from = todayIst(); const to = addDaysIso(from, 14);
  const trialBatches = (batches.data ?? []).filter((b) => b.trialAllowed && (b.seatsLeft ?? 0) > 0).slice(0, 6);
  const sess = useQueries({ queries: trialBatches.map((b) => ({ queryKey: ['batch', b.id, 'sessions', from, to], queryFn: async () => unwrap(await api.GET('/batches/{batchId}/sessions', { params: { path: { batchId: b.id! }, query: { from, to } } })) })) });
  const slots = useCoachSlots(coachId, sportCode, from, to);
  const [pid, setPid] = useState<string>(); const [pick, setPick] = useState<Choice>();
  const [done, setDone] = useState<Schemas['Booking']>();
  const list = players.data ?? [];
  useEffect(() => { if (!pid && list.length) setPid(list.find((p) => p.id === active.playerId && playerState(p, coach.data?.trialUsedByPlayerIds) === 'ok')?.id ?? list.find((p) => playerState(p, coach.data?.trialUsedByPlayerIds) === 'ok')?.id ?? list[0].id); }, [list, pid, active.playerId, coach.data?.trialUsedByPlayerIds]);

  const choices = useMemo(() => {
    const out: Choice[] = [];
    sess.forEach((q, i) => (q.data ?? []).forEach((s) => { if (s.startsAt && s.startsAt > new Date().toISOString()) out.push(sessionChoice(s, trialBatches[i])); }));
    (slots.data ?? []).filter((s) => s.status === 'OPEN').forEach((s) => out.push(slotChoice(s, t('trial.slot'), undefined)));
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sess.map((q) => q.dataUpdatedAt).join(','), slots.data, trialBatches.length]);
  const groups = groupByDate(choices.filter((c) => eligibleFor(list.find((p) => p.id === pid), c.eligibility)));

  const loading = coach.isLoading || players.isLoading || batches.isLoading || sess.some((q) => q.isLoading) || slots.isLoading;
  const failed = coach.error ?? players.error ?? batches.error;
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/discover'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>
      <Text variant="h2">{t('trial.title')}</Text>
    </View>
  );
  if (done) {
    const c = done.session?.startsAt ?? done.slot?.startsAt ?? pick?.startsAt ?? '';
    const held = done.status === 'HELD';
    const when = c ? `${dayLabel(istDate(c))} · ${istTimeLabel(c)}` : '';
    return (
      <Screen footer={<><Button flex variant="secondary" title={t('trial.back')} onPress={() => router.replace(`/coaches/${coachId}`)} />{!held ? <Button flex title={t('trial.calendar')} onPress={() => void Linking.openURL(calendarUrl(`${t('trial.title')}: ${coach.data?.displayName ?? ''}`, c, pick?.endsAt, pick?.venue))} /> : <Button flex variant="accent" title={t('common.continue')} onPress={() => router.push(`/pay/${done.id}?kind=booking&go=1`)} />}</>}>
        <View style={{ alignItems: 'center', gap: 10, paddingTop: 40 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: held ? colors.warningSoft : colors.successSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={held ? 'clock' : 'check'} size={36} color={held ? colors.warning : colors.success} /></View>
          <Text variant="h1" testID="trial-done">{held ? t('trial.held') : t('trial.done')}</Text>
          <Text color={colors.muted} style={{ textAlign: 'center' }}>{held ? t('trial.heldBody', { price: formatINR(done.pricePaise ?? 0) }) : t('trial.doneBody', { coach: coach.data?.displayName ?? '', when })}</Text>
          {!held ? <Text variant="sm" color={colors.muted} style={{ textAlign: 'center' }}>{t('trial.reminder')}</Text> : null}
        </View>
      </Screen>
    );
  }
  if (loading) return <Screen>{header}<Skeleton height={64} round={16} /><Skeleton height={64} round={16} /><Skeleton height={160} round={16} /></Screen>;
  if (failed) return <Screen>{header}<ErrorState message={errorMessage(errorCode(failed), t)} retryLabel={t('common.retry')} onRetry={() => { void coach.refetch(); void players.refetch(); void batches.refetch(); }} /></Screen>;
  const player = list.find((p) => p.id === pid); const ps = player ? playerState(player, coach.data?.trialUsedByPlayerIds) : 'ok';
  const price = pick?.pricePaise ?? 0;
  const confirm = () => {
    if (!pid || !pick) return;
    book.mutate(bookingBody(pid, pick), { onSuccess: (b) => setDone(b), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  };
  return (
    <Screen footer={<Button flex title={price > 0 ? t('trial.price', { price: formatINR(price) }) + ' · ' + t('trial.confirm') : t('trial.confirmFree')} loading={book.isPending} disabled={!pick || ps !== 'ok'} onPress={confirm} />}>
      {header}
      <Text variant="h2" style={{ fontSize: 14 }}>{t('trial.player')}</Text>
      {!list.length ? <EmptyState icon="users" title={t('trial.noPlayers')} actionLabel={t('family.add')} onAction={() => router.push('/family/add-child')} /> : list.map((p) => {
        const st = playerState(p, coach.data?.trialUsedByPlayerIds); const on = p.id === pid;
        return (
          <Pressable key={p.id} onPress={() => { setPid(p.id); setPick(undefined); }} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={p.displayName} style={{ minHeight: 56 }}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: on ? 2 : 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primarySoft : colors.card }}>
              <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} /> : null}</View>
              <View style={{ flex: 1 }}><Text weight={700}>{p.displayName}{p.isSelf ? ' (you)' : ''}</Text>{st === 'used' ? <Text variant="xs" color={colors.warning}>{t('trial.used')}</Text> : st === 'consent' ? <Text variant="xs" color={colors.warning}>{t('trial.needConsent', { name: p.firstName })}</Text> : null}</View>
            </Card>
          </Pressable>
        );
      })}
      <Text variant="h2" style={{ fontSize: 14 }}>{t('trial.pickSession')}</Text>
      {!groups.length ? <EmptyState icon="calendar" title={t('trial.none')} body={t('trial.noneBody')} /> : groups.map((g) => (
        <View key={g.date} style={{ gap: 8 }}>
          <Text variant="xs" weight={700} color={colors.muted}>{dayLabel(g.date)}</Text>
          {g.items.map((c) => {
            const on = pick?.key === c.key;
            return (
              <Pressable key={c.key} onPress={() => setPick(c)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${c.title} ${istTimeLabel(c.startsAt)}`} style={{ minHeight: 56, borderRadius: radius.md, borderWidth: on ? 2 : 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primarySoft : colors.card, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}><Text weight={700}>{istTimeLabel(c.startsAt)} · {c.title}</Text>{c.venue ? <Text variant="xs" color={colors.muted}>{c.venue}</Text> : null}</View>
                <Text weight={700} color={c.pricePaise > 0 ? colors.ink : colors.success}>{c.pricePaise > 0 ? formatINR(c.pricePaise) : t('trial.free')}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}
