import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, radius } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, Button, Card, EmptyState, ErrorState, formatINR, Icon, Pill, Skeleton, Text, Toggle, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useBatchPublic, useCreateEnrolment } from '../../src/api/payments';
import { usePlayers } from '../../src/api/family';
import { useActivePlayer } from '../../src/store/player';
import { errorCode } from '../../src/lib/api';
import { autopayMax, enrolBlock, planOptions, planPrice, type Plan } from '../../src/features/pay/pricing';

const Radio = ({ on }: { on: boolean }) => <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} /> : null}</View>;
const Row = ({ k, v, tone }: { k: string; v: string; tone?: string }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant="sm" color={colors.muted}>{k}</Text><Text variant="sm" weight={600} color={tone}>{v}</Text></View>;

/** S05 Enrol & pay (US-ENROL-02, US-PAY-01/02) */
export default function Enrol() {
  const { t } = useTranslation(); const { batchId } = useLocalSearchParams<{ batchId: string }>();
  const batch = useBatchPublic(batchId); const players = usePlayers(); const create = useCreateEnrolment(); const active = useActivePlayer();
  const [plan, setPlan] = useState<Plan>(); const [pid, setPid] = useState<string>(); const [method, setMethod] = useState<'UPI' | 'CARD' | 'NB'>('UPI'); const [autopay, setAutopay] = useState(false);
  const [wait, setWait] = useState<number | null>(null);
  const b = batch.data; const list = players.data ?? [];
  const plans = useMemo(() => (b ? planOptions(b) : []), [b]);
  useEffect(() => { if (!plan && plans.length) setPlan(plans[0]); }, [plans, plan]);
  useEffect(() => { if (b && !pid && list.length) setPid((list.find((p) => p.id === active.playerId && !enrolBlock(p, b)) ?? list.find((p) => !enrolBlock(p, b)) ?? list[0]).id); }, [b, list, pid, active.playerId]);
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/discover'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>
      <Text variant="h2" numberOfLines={1} style={{ flex: 1 }}>{t('enrol.title', { batch: b?.title ?? '' })}</Text>
    </View>
  );
  if (batch.isLoading || players.isLoading) return <Screen>{header}<Skeleton height={80} round={16} /><Skeleton height={64} round={16} /><Skeleton height={140} round={16} /></Screen>;
  if (batch.isError || !b) return <Screen>{header}{errorCode(batch.error) === 'NOT_FOUND' ? <EmptyState icon="search" title={t('enrol.notFound')} /> : <ErrorState message={errorMessage(errorCode(batch.error), t)} retryLabel={t('common.retry')} onRetry={() => { void batch.refetch(); }} />}</Screen>;
  if (wait != null) return (
    <Screen footer={<Button flex title={t('enrol.viewSessions')} onPress={() => router.replace(`/coaches/${b.coach?.id ?? ''}`)} />}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 48 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="clock" size={36} color={colors.warning} /></View>
        <Text variant="h1" testID="waitlisted">{t('enrol.waitlisted')}</Text>
        <Text color={colors.muted} style={{ textAlign: 'center' }}>{t('enrol.waitlistedBody', { n: wait })}</Text>
      </View>
    </Screen>
  );
  const full = (b.seatsLeft ?? 0) <= 0; const player = list.find((p) => p.id === pid); const block = player ? enrolBlock(player, b) : null;
  const price = plan ? planPrice(b, plan) : b.feePaise;
  const planLabel = (p: Plan) => (p === 'QUARTERLY' ? t('enrol.perQuarter', { price: formatINR(planPrice(b, p)), pct: b.quarterlyDiscountPct ?? 0 }) : t(p === 'MONTHLY' ? 'enrol.perMonth' : p === 'PER_SESSION' ? 'enrol.perSession' : 'enrol.perPackage', { price: formatINR(planPrice(b, p)) }));
  const submit = () => {
    if (!pid || !plan) return;
    create.mutate({ batchId: b.id!, playerId: pid, plan }, {
      onSuccess: (e) => {
        if (e.status === 'WAITLISTED') setWait(e.waitlistPosition ?? 1);
        else router.replace({ pathname: '/pay/[ref]', params: { ref: e.id!, kind: 'enrolment', autopay: autopay && plan === 'MONTHLY' ? '1' : '0', go: '1' } });
      },
      onError: (e) => toast(errorMessage(errorCode(e), t), 'error'),
    });
  };
  const blockMsg = block && player ? (block === 'consent' ? t('enrol.blockedConsent', { name: player.firstName }) : block === 'age' ? t('enrol.blockedAge', { name: player.firstName, min: b.minAge, max: b.maxAge }) : t('enrol.blockedGender', { name: player.firstName })) : null;
  return (
    <Screen footer={<Button flex variant="accent" testID="enrol-cta" title={full ? t('enrol.joinWaitlist') : t('enrol.pay', { price: formatINR(price) })} loading={create.isPending} disabled={!pid || !!block || !plan} onPress={submit} />}>
      {header}
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={b.coach?.displayName ?? ''} uri={b.coach?.photoUrl} size="md" />
        <View style={{ flex: 1 }}><Text weight={700}>{b.coach?.displayName} · {b.venue?.name}</Text><Text variant="xs" color={colors.muted}>{b.scheduleLabel}{b.startDate ? ` · ${t('enrol.starts', { date: b.startDate })}` : ''}</Text></View>
      </Card>
      {full ? <Text variant="sm" color={colors.warning} weight={600}>{t('enrol.full')}</Text> : null}
      <Text variant="h2" style={{ fontSize: 14 }}>{t('enrol.plan')}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {plans.map((p) => (
          <Pressable key={p} onPress={() => setPlan(p)} accessibilityRole="radio" accessibilityState={{ selected: plan === p }} accessibilityLabel={t(`enrol.${p}`)} style={{ flex: 1 }}>
            <Card style={{ borderWidth: 2, borderColor: plan === p ? colors.primary : colors.border, backgroundColor: plan === p ? colors.primarySoft : colors.card }}><Text weight={700}>{t(`enrol.${p}`)}</Text><Text variant="xs" color={colors.muted}>{planLabel(p)}</Text></Card>
          </Pressable>
        ))}
      </View>
      <Text variant="h2" style={{ fontSize: 14 }}>{t('enrol.player')}</Text>
      {!list.length ? <EmptyState icon="users" title={t('enrol.noPlayers')} actionLabel={t('family.add')} onAction={() => router.push('/family/add-child')} /> : list.map((p) => (
        <Pressable key={p.id} onPress={() => setPid(p.id)} accessibilityRole="radio" accessibilityState={{ selected: p.id === pid }} accessibilityLabel={p.displayName}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Radio on={p.id === pid} /><View style={{ flex: 1 }}><Text weight={700}>{p.displayName}{p.isSelf ? ` ${t('enrol.you')}` : ''}</Text><Text variant="xs" color={colors.muted}>{p.sports?.map((s) => s.level).filter(Boolean).join(' · ')}</Text></View></Card>
        </Pressable>
      ))}
      {blockMsg ? <Text variant="sm" weight={600} color={colors.danger} testID="enrol-blocked">{blockMsg}</Text> : null}
      <Card style={{ gap: 8 }}>
        <Row k={t('enrol.batchFee')} v={formatINR(price)} /><Row k={t('enrol.platformFee')} v={formatINR(0)} tone={colors.success} /><Row k={t('enrol.gst')} v={t('enrol.included')} />
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text weight={700}>{t('enrol.total')}</Text><Text size={18} weight={800}>{formatINR(price)}</Text></View>
      </Card>
      {!full ? (
        <Card style={{ gap: 12 }}>
          {([['UPI', 'enrol.upi'], ['CARD', 'enrol.card'], ['NB', 'enrol.netbanking']] as const).map(([k, label]) => (
            <Pressable key={k} onPress={() => setMethod(k)} accessibilityRole="radio" accessibilityState={{ selected: method === k }} accessibilityLabel={t(label)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 32 }}>
              <Radio on={method === k} /><Text weight={method === k ? 700 : 600} style={{ flex: 1 }}>{t(label)}</Text>{k === 'UPI' ? <Pill label={t('enrol.recommended')} /> : null}
            </Pressable>
          ))}
        </Card>
      ) : null}
      {!full && plan === 'MONTHLY' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.md }}>
          <View style={{ flex: 1 }}><Text weight={700} variant="sm">{t('enrol.autopay')}</Text><Text variant="label" color={colors.muted}>{t('enrol.autopaySub', { max: formatINR(autopayMax(price)) })}</Text></View>
          <Toggle label={t('enrol.autopay')} value={autopay} onChange={setAutopay} />
        </View>
      ) : null}
    </Screen>
  );
}
